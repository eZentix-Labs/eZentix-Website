import mongoose from 'mongoose'
import Bill from '../models/Bill.js'
import Business from '../models/Business.js'
import Entry from '../models/Entry.js'
import Measure from '../models/Measure.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'
import { clip } from '../utils/text.js'
import { recordsOf } from '../services/customerRecords.js'
import { alertTeam } from '../services/alerts.js'

/* GET /api/account: what an owner sees about their own business. Fields are
   named one by one so team-only ones (notes, who handles them, why a lead was
   lost) cannot slip out. */
export const getAccount = asyncHandler(async (req, res) => {
  const b = await Business.findOne({ owner: req.user._id }).lean()
  if (!b) throw httpError(404, 'No business on this account yet')
  const [entries, records] = await Promise.all([
    Entry.find({ business: b._id, shared: true }).sort({ createdAt: -1 }).limit(200).lean(),
    recordsOf(b._id, { money: true }),
  ])

  /* A customer only while the step says Sold. The day stays on record for
     someone who left; for someone marked Sold by mistake it is empty. */
  const customer = b.stage === 'sold'
  const history = entries.filter((e) => e.code !== 'customer' || customer || b.soldAt)

  res.json({
    ownerName: b.ownerName,
    name: b.name,
    phone: b.phone,
    area: b.area,
    customerSince: customer ? b.soldAt : null,
    demo: b.demo?.day && !b.demo.unproven ? { day: b.demo.day, time: b.demo.time, confirmed: b.demo.confirmed } : null,
    services: b.services,
    offersOk: Boolean(b.offersOkAt),
    since: b.createdAt,
    /* Who began it: they wrote to us, or we met or spoke first. */
    wroteFirst: ['website', 'whatsapp'].includes(b.source),
    bought: records.bought,
    work: records.work,
    measures: records.measures,
    /* A draft is still ours; a cancelled one is nobody's. */
    bills: records.bills.filter((x) => !['draft', 'cancelled'].includes(x.state)),
    history: history.map((e) => ({
      id: e._id,
      kind: e.kind,
      at: e.createdAt,
      text: e.text,
      code: e.code || '',
      data: e.data ?? null,
      ...(e.form ? { form: { kind: e.form.kind, message: e.form.message, services: e.form.services, demoDay: e.form.demoDay, demoTime: e.form.demoTime } } : {}),
    })),
  })
})

/* PATCH /api/account { offersOk }: the owner can stop offers at any time. */
export const updateAccount = asyncHandler(async (req, res) => {
  if (typeof req.body?.offersOk !== 'boolean') throw httpError(400, 'Nothing to change')
  await Business.updateOne({ owner: req.user._id }, { offersOkAt: req.body.offersOk ? new Date() : null })
  res.json({ ok: true })
})

const ownBusiness = async (req) => {
  const b = await Business.findOne({ owner: req.user._id })
  if (!b) throw httpError(404, 'No business on this account yet')
  return b
}

const tellTeam = async (b, message, now = new Date()) => {
  await Business.updateOne({ _id: b._id }, { unseen: true, lastEnquiryAt: now })
  return () => alertTeam(b.phone, { name: b.ownerName, business: b.name, type: b.type, area: b.area, message, services: [] }, now)
    .catch((err) => console.error('[alerts]', err))
}

/* POST /api/account/requests { text }: the owner asks for something. It
   reaches the team like an enquiry does.
   { quote, amount } instead says yes to a quote they see in their account. */
export const askForSomething = asyncHandler(async (req, res) => {
  if (req.body?.quote !== undefined) return agreeQuote(req, res)
  const text = clip(req.body?.text, 1000)
  if (!text) throw httpError(400, 'Write what you need first')
  const b = await ownBusiness(req)
  await Entry.create({ business: b._id, kind: 'enquiry', form: { kind: 'request', message: text, services: [] }, shared: true })
  const alert = await tellTeam(b, `From their account: ${text}`)
  res.status(201).json({ ok: true })
  return alert()
})

/* The amount they saw comes back with the yes, as with a starting number. The
   history line names no quote and no amount: staff may not see bills. */
async function agreeQuote(req, res) {
  const b = await ownBusiness(req)
  const { quote, amount } = req.body
  if (!mongoose.isValidObjectId(quote) || typeof quote !== 'string') throw httpError(404, 'Not found')
  const same = { _id: quote, business: b._id, kind: 'quote', amount: Number(amount) }
  const bill = await Bill.findOneAndUpdate({ ...same, state: 'sent' }, { $set: { state: 'agreed' } }, { returnDocument: 'after' })
  if (!bill) {
    if (await Bill.exists({ ...same, state: 'agreed' })) return res.json({ ok: true })
    throw httpError(409, 'This quote has changed. Please look again')
  }
  await Entry.create({ business: b._id, kind: 'change', text: 'Said yes to a quote', code: 'quote_agreed', data: { title: bill.title }, shared: true })
  const alert = await tellTeam(b, 'Said yes to a quote in their account')
  res.json({ ok: true })
  return alert()
}

/* POST /api/account/measures/:id/agree { value, month }: yes, that is where I
   started. The number they saw comes back with the yes, so nobody can agree
   to one that changed a moment ago. Saying yes twice is fine. */
export const agreeStart = asyncHandler(async (req, res) => {
  const b = await ownBusiness(req)
  const same = { _id: req.params.id, business: b._id, 'start.value': Number(req.body?.value) }
  if (typeof req.body?.month === 'string') same['start.month'] = req.body.month
  const m = await Measure.findOneAndUpdate({ ...same, agreedAt: null }, { $set: { agreedAt: new Date() }, $inc: { __v: 1 } }, { returnDocument: 'after' })
  if (!m) {
    if (await Measure.exists({ ...same, agreedAt: { $ne: null } })) return res.json({ ok: true })
    throw httpError(409, 'This number has changed. Please look again')
  }
  await Entry.create({ business: b._id, kind: 'change', text: `Agreed with the starting number: ${m.key}`, code: 'start_agreed', data: { key: m.key }, shared: true })
  return res.json({ ok: true })
})
