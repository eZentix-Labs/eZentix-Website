import { createHmac, timingSafeEqual } from 'node:crypto'
import mongoose from 'mongoose'
import Business from '../models/Business.js'
import Measure from '../models/Measure.js'
import Message from '../models/Message.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'
import { clip } from '../utils/text.js'
import { findMine, mine } from './crmController.js'
import { sendTemplate, sendText, waReady } from '../services/whatsapp/send.js'
import { fill, monthlyLine } from '../services/whatsapp/templates.js'
import { applyEarly, receive } from '../services/whatsapp/receive.js'

const same = (a, b) => {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''))
  return y.length > 0 && x.length === y.length && timingSafeEqual(x, y)
}

/* GET /api/whatsapp/webhook: Meta checks the address once, when it is set. */
export const checkWebhook = (req, res) =>
  (req.query['hub.mode'] === 'subscribe' && same(req.query['hub.verify_token'], process.env.WA_VERIFY_TOKEN)
    ? res.type('text/plain').send(String(req.query['hub.challenge'] ?? ''))
    : res.status(403).json({ message: 'No' }))

/* POST /api/whatsapp/webhook. Meta signs each call with the app's secret; a
   partner that cannot sign sends our own secret in a header. Without either
   one set, nothing is accepted. */
export const takeWebhook = asyncHandler(async (req, res) => {
  const { WA_APP_SECRET, WA_WEBHOOK_SECRET } = process.env
  if (!Buffer.isBuffer(req.body)) throw httpError(400, 'Nothing sent')
  const right = WA_APP_SECRET
    ? same(req.get('x-hub-signature-256'), `sha256=${createHmac('sha256', WA_APP_SECRET).update(req.body).digest('hex')}`)
    : same(req.get('x-webhook-secret'), WA_WEBHOOK_SECRET)
  if (!right) throw httpError(403, 'No')
  let body
  try { body = JSON.parse(req.body.toString('utf8')) } catch { throw httpError(400, 'Not JSON') }
  /* An error here makes WhatsApp send it again, and nothing is saved twice. */
  await receive(body)
  res.json({ ok: true })
})

const DAY = 24 * 60 * 60 * 1000
const canWrite = (b) => Boolean(b.lastInAt) && Date.now() - b.lastInAt.getTime() < DAY

/* Staff never see a customer's money, so they are told that the numbers were
   sent and not what they were. */
const HIDDEN = 'Their monthly numbers. Only an admin can read this message'
const words = (m, user) => (m.money && user.role !== 'admin' ? HIDDEN : m.text)

/* A message still "sending" after this long was cut off, by a restart for
   example. It may have gone out. */
const CUT_OFF_MS = 60 * 1000
const UNSURE = 'We do not know if this went out. Look on the phone before you send it again'
function show(m, user) {
  const cutOff = m.state === 'sending' && Date.now() - m.at.getTime() > CUT_OFF_MS
  return {
    id: m._id, way: m.way, from: m.from, type: m.type, text: words(m, user), byName: m.byName, at: m.at,
    state: cutOff ? 'unsure' : m.state, problem: cutOff ? UNSURE : m.problem,
  }
}

const PAGE = 200

/* GET /api/crm/chats?skip= : everyone with messages, newest first. `more`
   says that there are older ones. */
export const listChats = asyncHandler(async (req, res) => {
  const skip = Math.min(Math.max(Math.trunc(Number(req.query.skip)) || 0, 0), 1e6)
  const found = await Business.find({ ...mine(req.user), lastMessageAt: { $ne: null } })
    .sort({ lastMessageAt: -1, _id: -1 }).skip(skip).limit(PAGE + 1).lean()
  const rows = found.slice(0, PAGE)
  const last = await Message.aggregate([
    { $match: { business: { $in: rows.map((b) => b._id) } } }, { $sort: { business: 1, at: -1, _id: -1 } },
    { $group: { _id: '$business', type: { $first: '$type' }, text: { $first: '$text' }, way: { $first: '$way' }, money: { $first: '$money' } } },
  ])
  const of = new Map(last.map((m) => [String(m._id), { type: m.type, text: words(m, req.user).slice(0, 140), way: m.way }]))
  res.json({
    ready: waReady(),
    more: found.length > PAGE,
    chats: rows.map((b) => ({ id: b._id, name: b.name, ownerName: b.ownerName, phone: b.phone, unread: b.unread, at: b.lastMessageAt, last: of.get(String(b._id)) ?? null })),
  })
})

/* GET /api/crm/businesses/:id/messages?before=<message id> : the newest ones,
   or the ones before a message. `more` says that there are older ones. */
export const listMessages = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  const where = { business: b._id }
  if (req.query.before) {
    const from = mongoose.isValidObjectId(req.query.before) && await Message.findOne({ _id: req.query.before, business: b._id }, 'at').lean()
    if (!from) throw httpError(404, 'Not found')
    where.$or = [{ at: { $lt: from.at } }, { at: from.at, _id: { $lt: from._id } }]
  }
  const found = await Message.find(where).sort({ at: -1, _id: -1 }).limit(PAGE + 1).lean()
  /* Only as many as there were: one that came in just now is not read yet. */
  if (b.unread && !where.$or) await Business.updateOne({ _id: b._id, unread: b.unread }, { unread: 0 })
  res.json({ ready: waReady(), canWrite: canWrite(b), more: found.length > PAGE, messages: found.slice(0, PAGE).reverse().map((m) => show(m, req.user)) })
})

/* POST /api/crm/businesses/:id/messages { text } or { template }. Our own
   words are allowed for 24 hours after the owner last wrote; after that,
   WhatsApp only takes a message it has approved. */
export const sendMessage = asyncHandler(async (req, res) => {
  const b = await findMine(req)
  if (!waReady()) throw httpError(503, 'WhatsApp is not connected yet')
  const { template } = req.body ?? {}
  let text = clip(req.body?.text, 4000)
  let go
  if (template) {
    const values = await valuesFor(template, b, req.user)
    text = fill(template, values)
    go = () => sendTemplate(b.phone, template, values)
  } else {
    if (!text) throw httpError(400, 'Write something first')
    if (!canWrite(b)) throw httpError(409, 'They last wrote more than 24 hours ago. Send the ready message first')
    go = () => sendText(b.phone, text)
  }

  const now = new Date()
  const m = await Message.create({ business: b._id, way: 'out', from: 'here', text, state: 'sending', byName: req.user.name, at: now, money: template === 'monthly_numbers' })
  try {
    m.waId = await go()
    m.state = 'sent'
  } catch (err) {
    m.state = err.unsure ? 'unsure' : 'failed'
    m.problem = err.unsure ? UNSURE : clip(err.message, 300)
    console.error('[whatsapp] not sent:', clip(err.message, 300))
  }
  /* It has gone out by now. An error here would make them send it twice, so
     they get the true answer and the log gets the problem. */
  try {
    await m.save().catch(() => m.save())
    if (m.waId) await applyEarly(m.waId)
    await Business.updateOne({ _id: b._id }, { $max: { lastMessageAt: now } })
  } catch (err) {
    console.error('[whatsapp] sent, but not written down:', err.message)
  }
  res.status(201).json({ message: show(m, req.user) })
})

async function valuesFor(template, b, user) {
  const name = b.ownerName || b.name || 'there'
  if (template === 'follow_up') return [name]
  if (template === 'monthly_numbers') {
    if (user.role !== 'admin') throw httpError(403, 'Only an admin can send the numbers')
    if (b.stage !== 'sold') throw httpError(400, 'They are not a customer yet')
    const got = monthlyLine(await Measure.find({ business: b._id }).lean())
    if (!got) throw httpError(400, 'Write down a month of numbers first')
    return [name, got.month, got.line]
  }
  throw httpError(400, 'Unknown message')
}
