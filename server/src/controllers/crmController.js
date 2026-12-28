import mongoose from 'mongoose'
import Business, { SOURCES, STAGES } from '../models/Business.js'
import Entry from '../models/Entry.js'
import LoginCode from '../models/LoginCode.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'
import { normalisePhone, plainDigits } from '../utils/phone.js'
import { clip, clipDay, clipList, escapeRegExp, today } from '../utils/text.js'
import Message from '../models/Message.js'
import { MEASURES } from '../models/Measure.js'
import { forgetTries } from '../services/loginTries.js'
import { fill, monthlyLine } from '../services/whatsapp/templates.js'
import { openRecord } from '../services/records.js'
import { recordsOf, removeRecordsOf } from '../services/customerRecords.js'

const STAGE_NAMES = { new: 'New', talking: 'Talking', demo: 'Demo booked', quote: 'Quote sent', sold: 'Sold', lost: 'Lost' }

/* Admins see every business, staff only the ones given to them. Every query
   in this file starts from here. */
export const mine = (user) => (user.role === 'admin' ? {} : { assignedTo: user._id })

const withPerson = (q) => q.populate('assignedTo', 'name')
const show = (b) => ({
  id: b._id, phone: b.phone, ownerName: b.ownerName, name: b.name, type: b.type, area: b.area,
  stage: b.stage, lostReason: b.lostReason, soldAt: b.soldAt, source: b.source, services: b.services,
  assignedTo: b.assignedTo ? { id: b.assignedTo._id, name: b.assignedTo.name } : null,
  nextCall: b.nextCall,
  demo: b.demo?.day ? { day: b.demo.day, time: b.demo.time, confirmed: b.demo.confirmed } : null,
  offersOk: Boolean(b.offersOkAt), unseen: b.unseen, unread: b.unread ?? 0, lastInAt: b.lastInAt ?? null, lastEnquiryAt: b.lastEnquiryAt, createdAt: b.createdAt,
})

export async function findMine(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Not found')
  const b = await withPerson(Business.findOne({ _id: req.params.id, ...mine(req.user) }))
  if (!b) throw httpError(404, 'Not found')
  return b
}

const note = (business, user, kind, text, shared = false, code = '', data = null) =>
  Entry.create({ business: business._id, kind, text, code, data, by: user._id, byName: user.name || user.email, shared })

/* Who the Today page is about: a message nobody has read, a call that is due,
   a demo ahead or one whose day passed with nothing done, and leads nobody
   looks after. */
const needsUs = () => ({
  stage: { $ne: 'lost' },
  $or: [
    { unseen: true }, { unread: { $gt: 0 } }, { stage: 'new' }, { nextCall: { $ne: null, $lte: today() } }, { 'demo.day': { $gte: today() } },
    { 'demo.day': { $ne: null }, stage: { $in: ['talking', 'demo'] } }, { assignedTo: null, stage: { $ne: 'sold' } },
  ],
})

/* GET /api/crm/businesses?q=&stage=&show= : newest activity first, with how
   many there are in each step. ?for=today gives the Today page its people. */
export const listBusinesses = asyncHandler(async (req, res) => {
  const all = [mine(req.user)]
  const forToday = req.query.for === 'today'
  const q = clip(req.query.q, 80)
  if (forToday) all.push(needsUs())
  if (q) {
    const has = new RegExp(escapeRegExp(q), 'i')
    /* Numbers are kept as 9198..., however they are typed: 098..., +91 98... */
    const digits = plainDigits(q).replace(/\D/g, '').replace(/^0+/, '')
    all.push({ $or: [{ name: has }, { ownerName: has }, { area: has }, ...(digits.length > 2 ? [{ phone: new RegExp(digits) }] : [])] })
  }
  const found = { $and: all }
  const stage = STAGES.includes(req.query.stage) ? req.query.stage : ''
  const limit = forToday ? 2000 : Math.min(Math.max(Number.parseInt(req.query.show, 10) || 500, 1), 5000)
  const [rows, steps] = await Promise.all([
    Business.aggregate([
      { $match: stage ? { $and: [found, { stage }] } : found },
      { $addFields: { activeAt: { $max: ['$lastEnquiryAt', '$lastMessageAt', '$createdAt'] } } },
      { $sort: { activeAt: -1, _id: -1 } }, { $limit: limit + 1 },
    ]),
    Business.aggregate([{ $match: found }, { $group: { _id: '$stage', n: { $sum: 1 } } }]),
  ])
  await Business.populate(rows, { path: 'assignedTo', select: 'name' })
  res.json({ businesses: rows.slice(0, limit).map(show), more: rows.length > limit, counts: Object.fromEntries(steps.map((x) => [x._id, x.n])) })
})

/* POST /api/crm/businesses: someone who called or walked in. */
export const addBusiness = asyncHandler(async (req, res) => {
  const phone = normalisePhone(req.body?.phone)
  if (!phone) throw httpError(400, 'Please check the phone number. It should have 10 digits')
  const { business, created } = await openRecord(phone, {
    ownerName: clip(req.body.ownerName, 80),
    name: clip(req.body.name, 120),
    type: clip(req.body.type, 60),
    area: clip(req.body.area, 80),
    source: SOURCES.includes(req.body.source) ? req.body.source : 'phone',
    assignedTo: req.user._id,
  })
  if (!created) {
    const visible = await Business.exists({ _id: business._id, ...mine(req.user) })
    throw httpError(409, visible ? 'This number is already in the list'
      : business.assignedTo ? 'This number is already with someone else on the team'
        : 'This number is already in the list, but nobody looks after it yet. Ask an admin to give it to you')
  }
  await note(business, req.user, 'change', 'Added by hand')
  res.status(201).json({ id: business._id })
})

/* Lines about bills and money numbers, which staff may not see. */
const MONEY = Object.keys(MEASURES).filter((k) => MEASURES[k].money)
const NO_MONEY = { code: { $nin: ['bill_changed', 'bill_removed'] }, 'data.key': { $nin: MONEY } }

/* The monthly WhatsApp message word for word as whatsappController sends it,
   so an admin can read it first. */
function monthlyMessage(b, measures) {
  const got = b.stage === 'sold' && monthlyLine(measures)
  return got ? fill('monthly_numbers', [b.ownerName || b.name || 'there', got.month, got.line]) : ''
}

/* GET /api/crm/businesses/:id. Opening it marks a new enquiry as seen; with
   ?again=1, an open page looking again by itself, it stays new. */
export const getBusiness = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  const admin = req.user.role === 'admin'
  const entries = await Entry.find({ business: b._id, ...(admin ? {} : NO_MONEY) }).sort({ createdAt: -1 }).limit(300).lean()
  const opened = !req.query.again
  if (opened && b.unseen) await Business.updateOne({ _id: b._id }, { unseen: false })
  const [owner, records] = await Promise.all([User.findById(b.owner, 'verifiedAt').lean(), recordsOf(b._id, { money: admin })])
  res.json({
    business: { ...show(b), unseen: opened ? false : b.unseen, signedInOnce: Boolean(owner?.verifiedAt) },
    ...records,
    ...(admin ? { monthly: monthlyMessage(b, records.measures) } : {}),
    entries: entries.map((e) => ({ id: e._id, kind: e.kind, text: e.text, form: e.form, byName: e.byName, shared: e.shared, at: e.createdAt, key: e.data?.key ?? '' })),
  })
})

const PLAIN = { ownerName: ['Owner’s name', 80], name: ['Business name', 120], type: ['Kind of business', 60], area: ['Place', 80] }
const LABELS = { ...Object.fromEntries(Object.entries(PLAIN).map(([k, [label]]) => [k, label])), phone: 'Phone number', services: 'What they want', stage: 'The step', nextCall: 'Next call', demo: 'The demo', assignedTo: 'Who looks after them', soldOn: 'Customer since' }
const dayIn = (at) => (at ? new Date(at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '')
const plain = (b) => ({
  phone: b.phone, ownerName: b.ownerName, name: b.name, type: b.type, area: b.area, services: b.services.join(', '), stage: b.stage, nextCall: b.nextCall ?? '',
  demo: b.demo?.day ? [b.demo.day, b.demo.time, b.demo.confirmed].join(' ') : '', assignedTo: String(b.assignedTo?._id ?? ''), soldOn: dayIn(b.soldAt),
})

/* 412: what the page showed when this person began is no longer so. Nothing
   is saved; the page loads the newest and they may save again. */
export const changedMeanwhile = (label, value) =>
  httpError(412, `${label} was changed while you had this open. ${value === '' ? 'It is empty now' : `Now it is “${value}”`}. If yours is right, save again`)

function checkBefore(b, body) {
  const before = body.before && typeof body.before === 'object' ? body.before : {}
  const now = plain(b)
  for (const k of Object.keys(LABELS)) {
    if (!Object.hasOwn(body, k) || typeof before[k] !== 'string') continue
    const was = k === 'phone' ? normalisePhone(before.phone) : before[k]
    const wanted = Array.isArray(body[k]) ? body[k].join(', ') : k === 'phone' ? normalisePhone(body.phone) : String(body[k] ?? '')
    if (was === now[k] || wanted === now[k]) continue
    const words = { stage: STAGE_NAMES[now.stage], demo: b.demo?.day ? `${b.demo.day}${b.demo.time ? `, ${b.demo.time.toLowerCase()}` : ''}` : '', assignedTo: b.assignedTo?.name ?? '' }
    throw changedMeanwhile(LABELS[k], words[k] ?? now[k])
  }
}

/* A day that has not passed and is not years away. */
function dayAhead(v, message) {
  const day = clipDay(v)
  const now = today()
  if (!day || day < now || day > `${Number(now.slice(0, 4)) + 2}${now.slice(4)}`) throw httpError(400, message)
  return day
}

/* The phone is also how the owner signs in, so the account moves with it and
   whoever got in with the wrong number is signed out. */
async function newPhone(b, user, raw, log) {
  if (user.role !== 'admin') throw httpError(403, 'Only an admin can change the phone number')
  const phone = normalisePhone(raw)
  if (!phone) throw httpError(400, 'Please check the phone number. It should have 10 digits')
  const old = b.phone
  if (phone === old) return null
  if (await User.exists({ phone, _id: { $ne: b.owner } }) || await Business.exists({ phone, _id: { $ne: b._id } })) throw httpError(409, 'This number is already in use for someone else')
  log.push([`Phone number: +${old} to +${phone}`])
  b.phone = phone
  /* The new number has not written to us, so WhatsApp's 24 hours do not count. */
  b.lastInAt = null
  return {
    go: () => User.updateOne({ _id: b.owner }, { $set: { phone, verifiedAt: null }, $inc: { tokenVersion: 1 } }),
    back: () => User.updateOne({ _id: b.owner }, { $set: { phone: old } }),
    done: () => LoginCode.deleteMany({ phone: old }),
  }
}

/* PATCH /api/crm/businesses/:id. Only the fields sent are touched, and every
   change is written into the history. `before` says what the page showed for
   those fields, so nobody undoes a colleague's change without knowing.
     demo null cancels it; with demoDone true it took place
     soldOn       the day they really became a customer
     keepCustomer going back from Sold to an earlier step normally means Sold
                  was a mistake; true keeps the day they became a customer */
export const updateBusiness = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  const body = req.body && typeof req.body === 'object' ? { ...req.body } : {}
  const log = []
  const has = (k) => Object.hasOwn(body, k)
  checkBefore(b, body)

  const change = (label, old, now) => { if (old !== now) log.push([now === '' ? `${label} taken out: ${old}` : old === '' ? `${label}: ${now}` : `${label}: ${old} to ${now}`]) }
  for (const [k, [label, max]] of Object.entries(PLAIN)) if (has(k)) { const v = clip(body[k], max); change(label, b[k], v); b[k] = v }
  if (has('services')) { const v = clipList(body.services, 20, 100); change(LABELS.services, b.services.join(', '), v.join(', ')); b.services = v }
  const phone = has('phone') ? await newPhone(b, req.user, body.phone, log) : null

  if (has('nextCall') && body.nextCall !== b.nextCall) {
    const day = body.nextCall === null ? null : dayAhead(body.nextCall, 'Pick a day for the call, from today onwards')
    log.push([day ? `Next call set for ${day}` : 'Next call cleared'])
    b.nextCall = day
  }

  if (has('demo')) {
    const wanted = body.demo === null ? null : clipDay(body.demo?.day)
    const day = wanted === null && body.demo === null ? null : wanted === b.demo.day && wanted ? wanted : dayAhead(body.demo?.day, 'Pick a day for the demo, from today onwards')
    const confirmed = Boolean(day) && body.demo.confirmed === true
    const time = day ? clip(body.demo.time, 20) : ''
    if (!day && body.demoDone === true && b.demo.day) log.push([`Demo done, it was for ${b.demo.day}`])
    else if (day !== b.demo.day || time !== b.demo.time || confirmed !== b.demo.confirmed) {
      log.push([!day ? 'Demo cancelled' : `Demo ${confirmed ? 'fixed' : 'asked'} for ${day}${time ? `, ${time.toLowerCase()}` : ''}`, !(b.demo.unproven && !confirmed),
        !day ? 'demo_cancelled' : confirmed ? 'demo_fixed' : 'demo_asked', { day, time }])
    }
    b.demo = { day, time, confirmed }
    if (confirmed && ['new', 'talking'].includes(b.stage) && !has('stage')) body.stage = 'demo'
  }

  let undoSold = false
  if (has('stage') && body.stage !== b.stage) {
    if (!STAGES.includes(body.stage)) throw httpError(400, 'Unknown step')
    const reason = clip(body.lostReason, 200)
    if (body.stage === 'lost' && !reason) throw httpError(400, 'Write why it was lost')
    log.push([`${STAGE_NAMES[b.stage]} to ${STAGE_NAMES[body.stage]}${reason && body.stage === 'lost' ? `: ${reason}` : ''}`])
    const late = (s) => s === 'sold' || s === 'lost'
    if (b.soldAt && late(b.stage) && !late(body.stage) && body.keepCustomer !== true) {
      undoSold = true
      b.soldAt = null
      log.push(['Marked Sold by mistake, taken back'])
    }
    b.stage = body.stage
    b.lostReason = body.stage === 'lost' ? reason : ''
    if (b.stage === 'sold' && !b.soldAt) {
      b.soldAt = new Date()
      log.push(['Became a customer', true, 'customer'])
    }
  }

  let moveSold = false
  if (has('soldOn')) {
    const day = clipDay(body.soldOn)
    if (b.stage !== 'sold') throw httpError(400, 'They are not a customer yet')
    if (!day || day > today() || day < '2000-01-01') throw httpError(400, 'Pick the day they became a customer. It cannot be after today')
    if (day !== dayIn(b.soldAt)) {
      log.push([`Customer since: ${dayIn(b.soldAt)} to ${day}`])
      b.soldAt = day === today() ? new Date() : new Date(`${day}T12:00:00+05:30`)
      moveSold = true
    }
  }

  if (has('assignedTo')) {
    if (req.user.role !== 'admin') throw httpError(403, 'Only an admin can hand a business to someone else')
    const person = body.assignedTo === null ? null
      : mongoose.isValidObjectId(body.assignedTo) && await User.findOne({ _id: body.assignedTo, role: { $in: ['staff', 'admin'] }, active: true })
    if (body.assignedTo !== null && !person) throw httpError(400, 'Pick someone from the team')
    if (String(b.assignedTo?._id ?? '') !== String(person?._id ?? '')) log.push([person ? `Given to ${person.name}` : 'Given to nobody'])
    b.assignedTo = person?._id ?? null
  }

  await phone?.go()
  try {
    await b.save()
  } catch (err) {
    await phone?.back()
    throw err
  }
  await phone?.done()
  for (const [text, shared, code, data] of log) await note(b, req.user, 'change', text, shared, code, data)
  /* The owner's history has a line for the day they joined. Take it from
     their view, or move it to the right day. */
  if (undoSold) await Entry.updateMany({ business: b._id, code: 'customer' }, { $set: { shared: false } })
  if (moveSold) {
    const line = await Entry.findOne({ business: b._id, code: 'customer', shared: true }).sort({ createdAt: -1 }).lean()
    /* Straight to the collection: Mongoose never changes a createdAt. */
    if (line) await Entry.collection.updateOne({ _id: line._id }, { $set: { createdAt: b.soldAt } })
  }
  res.json({ business: show(await withPerson(Business.findById(b._id)).lean()) })
})

/* DELETE /api/crm/businesses/:id, admin only: an owner has asked us to delete
   their details, as the privacy page promises. Everything goes, the login
   included. */
export const deleteBusiness = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  await Entry.deleteMany({ business: b._id })
  await Message.deleteMany({ business: b._id })
  await removeRecordsOf(b._id)
  await LoginCode.deleteMany({ phone: b.phone })
  await User.deleteOne({ _id: b.owner, role: 'customer' })
  await b.deleteOne()
  res.json({ ok: true })
})

/* POST /api/crm/businesses/:id/notes { text, shared } */
export const addNote = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  const text = clip(req.body?.text, 2000)
  if (!text) throw httpError(400, 'Write something first')
  const e = await note(b, req.user, 'note', text, req.body.shared === true)
  res.status(201).json({ id: e._id })
})

/* GET /api/crm/team: staff need names, only admins need the rest. */
export const listTeam = asyncHandler(async (req, res) => {
  const people = await User.find({ role: { $in: ['staff', 'admin'] } }).sort({ name: 1 })
  res.json({ team: people.map((p) => (req.user.role === 'admin' ? p.toPublic() : { id: p._id, name: p.name, active: p.active })) })
})

/* POST /api/crm/team, admin only. */
export const addTeamMember = asyncHandler(async (req, res) => {
  const { password, role } = req.body ?? {}
  const name = clip(req.body?.name, 80)
  const email = clip(req.body?.email, 200)
  if (!name || !email || typeof password !== 'string') throw httpError(400, 'Name, email and password are needed')
  const user = await User.create({ name, email, password, role: role === 'admin' ? 'admin' : 'staff', mustChange: true })
  res.status(201).json({ user: user.toPublic() })
})

/* PATCH /api/crm/team/:id { active } or { password }, admin only. Either one
   ends the person's sign-ins at once. With a password from an admin they are
   asked to pick their own when they next sign in. */
export const updateTeamMember = asyncHandler(async (req, res) => {
  const { active, password } = req.body ?? {}
  if (typeof active !== 'boolean' && typeof password !== 'string') throw httpError(400, 'Nothing to change')
  if (String(req.user._id) === req.params.id) throw httpError(400, typeof active === 'boolean' ? 'You cannot close your own login' : 'Use “Change your password” for your own')
  const user = mongoose.isValidObjectId(req.params.id) && await User.findOne({ _id: req.params.id, role: { $in: ['staff', 'admin'] } })
  if (!user) throw httpError(404, 'Not found')
  if (typeof password === 'string') {
    if (password.length < 10) throw httpError(400, 'Password must be at least 10 characters')
    Object.assign(user, { password, mustChange: true })
    forgetTries(user.email)
  }
  if (active === false && user.active) user.tokenVersion = (user.tokenVersion ?? 0) + 1
  if (typeof active === 'boolean') user.active = active
  await user.save()
  res.json({ user: user.toPublic() })
})
