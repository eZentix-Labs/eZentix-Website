import mongoose from 'mongoose'
import Entry from '../models/Entry.js'
import Measure, { MEASURES } from '../models/Measure.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'
import { KINDS, amount, readMonth, readSource, showMeasure } from '../services/customerRecords.js'
import { changedMeanwhile, findMine } from './crmController.js'

/* What a customer has with us: services, work, numbers and bills. */
const say = (b, user, { text, code = '', data = null, shared = true }) =>
  Entry.create({ business: b._id, kind: 'change', text, code, data, shared, by: user._id, byName: user.name })

const kindOf = (req) => {
  const kind = Object.hasOwn(KINDS, req.params.kind) && KINDS[req.params.kind]
  if (!kind) throw httpError(404, 'Not found')
  if (kind.adminOnly && req.user.role !== 'admin') throw httpError(403, 'Only an admin can open this')
  return kind
}
async function findItem(Model, b, id) {
  const doc = mongoose.isValidObjectId(id) && await Model.findOne({ _id: id, business: b._id })
  if (!doc) throw httpError(404, 'Not found')
  return doc
}

/* POST /api/crm/businesses/:id/records/:kind */
export const addItem = asyncHandler(async (req, res) => {
  const kind = kindOf(req)
  const b = await findMine(req)
  const doc = await kind.Model.create({ ...kind.read(req.body ?? {}), business: b._id })
  const news = kind.news(doc, null)
  if (news) await say(b, req.user, news)
  res.status(201).json({ item: kind.show(doc) })
})

/* PATCH /api/crm/businesses/:id/records/:kind/:item. Only the fields sent
   change. `before` holds what the form showed for them: when a colleague has
   changed one since, nothing is saved. */
const FIELD_NAMES = { name: 'Service', title: 'Title', pillar: 'Part', kind: 'Bill or quote', amount: 'Amount', number: 'Bill number', state: 'How it stands', startedOn: 'Start day', day: 'Day', dueOn: 'Pay by', paidOn: 'Paid on', service: 'Service', text: 'What changed for them', note: 'The line for the owner', link: 'Link' }
export const changeItem = asyncHandler(async (req, res) => {
  const kind = kindOf(req)
  const b = await findMine(req)
  const doc = await findItem(kind.Model, b, req.params.item)
  const was = kind.show(doc)
  const { before, ...body } = req.body ?? {}
  const same = (x, y) => String(x ?? '') === String(y ?? '')
  for (const [k, label] of Object.entries(FIELD_NAMES)) {
    if (!Object.hasOwn(body, k) || !Object.hasOwn(was, k) || !Object.hasOwn(before ?? {}, k)) continue
    if (!same(before[k], was[k]) && !same(body[k], was[k])) throw changedMeanwhile(label, was[k] ?? '')
  }
  doc.set(kind.read({ ...was, ...body }))
  await doc.save()
  const now = kind.show(doc)
  const news = kind.news(doc, was)
  if (news) await say(b, req.user, news)
  const changed = Object.keys(FIELD_NAMES).filter((k) => Object.hasOwn(now, k) && !same(now[k], was[k]) && !(news && k === 'state'))
  if (changed.length) await say(b, req.user, { text: `Changed ${now.title ?? now.name}: ${changed.map((k) => FIELD_NAMES[k].toLowerCase()).join(', ')}`, code: kind.adminOnly ? 'bill_changed' : '', shared: false })
  res.json({ item: kind.show(doc) })
})

/* DELETE /api/crm/businesses/:id/records/:kind/:item */
export const removeItem = asyncHandler(async (req, res) => {
  const kind = kindOf(req)
  const b = await findMine(req)
  const doc = await findItem(kind.Model, b, req.params.item)
  await doc.deleteOne()
  await say(b, req.user, { text: `Removed: ${doc.title ?? doc.name}`, code: kind.adminOnly ? 'bill_removed' : '', shared: false })
  res.json({ ok: true })
})

const plainly = (n) => n.toLocaleString('en-IN')
const mayTouch = (user, key) => { if (MEASURES[key].money && user.role !== 'admin') throw httpError(403, 'Only an admin can open money numbers') }

/* POST /api/crm/businesses/:id/measures { key, start, month, source } */
export const addMeasure = asyncHandler(async (req, res) => {
  const { key, start, month, source } = req.body ?? {}
  if (typeof key !== 'string' || !Object.hasOwn(MEASURES, key)) throw httpError(400, 'Pick a number to follow')
  mayTouch(req.user, key)
  const b = await findMine(req)
  if (await Measure.exists({ business: b._id, key })) throw httpError(409, 'We already follow this number')
  const m = await Measure.create({ business: b._id, key, source: readSource(source), start: { value: amount(start), month: readMonth(month) } })
  res.status(201).json({ item: showMeasure(m) })
})

/* PATCH /api/crm/businesses/:id/measures/:item
   { month, value } writes down a month (value null takes it out), or
   { start, startMonth } corrects the start before the owner has agreed.
   `before` is the number the page showed there, or null for none. */
export const changeMeasure = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  const m = await findItem(Measure, b, req.params.item)
  mayTouch(req.user, m.key)
  const { month, value, start, startMonth, before } = req.body ?? {}
  const check = (now) => { if (before !== undefined && before !== now) throw changedMeanwhile('This number', now ?? '') }
  let line = ''
  if (start !== undefined) {
    if (m.agreedAt) throw httpError(409, 'The owner has agreed with this starting number, so it stays')
    check(m.start.value)
    const was = m.start.value
    m.start = { value: amount(start), month: startMonth ? readMonth(startMonth) : m.start.month }
    if (m.readings.some((r) => r.month <= m.start.month)) throw httpError(400, 'Some months you wrote down come before that start')
    if (was !== m.start.value) line = `${m.key}, starting number: ${plainly(was)} to ${plainly(m.start.value)}`
  } else {
    const at = readMonth(month)
    if (at <= m.start.month) throw httpError(400, 'Pick a month after the starting month')
    const was = m.readings.find((r) => r.month === at)?.value ?? null
    check(was)
    m.readings = m.readings.filter((r) => r.month !== at)
    const now = value === null ? null : amount(value)
    if (now !== null) m.readings.push({ month: at, value: now })
    if (was !== null && was !== now) line = now === null ? `${m.key}, ${at} taken out: ${plainly(was)}` : `${m.key}, ${at}: ${plainly(was)} to ${plainly(now)}`
  }
  try {
    await m.save()
  } catch (err) {
    if (err.name === 'VersionError') throw httpError(409, 'Someone else changed this just now. Try again')
    throw err
  }
  if (line) await say(b, req.user, { text: line, data: { key: m.key }, shared: false })
  res.json({ item: showMeasure(m) })
})

/* DELETE /api/crm/businesses/:id/measures/:item. One the owner has agreed
   with can go too, but the owner can see that it went. */
export const removeMeasure = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  const m = await findItem(Measure, b, req.params.item)
  mayTouch(req.user, m.key)
  await m.deleteOne()
  await say(b, req.user, { text: `Stopped following: ${m.key}`, code: 'measure_removed', data: { key: m.key }, shared: Boolean(m.agreedAt) })
  res.json({ ok: true })
})
