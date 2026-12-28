import Business from '../../models/Business.js'
import EarlyNotice from '../../models/EarlyNotice.js'
import Message from '../../models/Message.js'
import { clip } from '../../utils/text.js'
import { normalisePhone } from '../../utils/phone.js'
import { openRecord } from '../records.js'

/*
 * Reads what WhatsApp sends us: messages from owners, messages our team typed
 * on the phone, whether ours arrived, and owners who said stop. Anything may
 * come twice or out of order.
 */

/* WhatsApp has already checked the number, so one we would not accept in a form
   is still kept as it came. */
function phoneOf(v) {
  const digits = String(v ?? '').replace(/\D/g, '')
  return normalisePhone(`+${digits}`) ?? (/^\d{8,15}$/.test(digits) ? digits : null)
}
const when = (v) => { const s = Number(v); return new Date(s > 0 && s * 1000 < Date.now() + 60000 ? s * 1000 : Date.now()) }

function textOf(m) {
  const part = m[m.type] ?? {}
  if (m.type === 'text') return clip(part.body, 5000)
  if (m.type === 'button') return clip(part.text, 1000)
  if (m.type === 'interactive') return clip(part.button_reply?.title ?? part.list_reply?.title, 1000)
  if (m.type === 'location') return clip([part.name, part.address, `${part.latitude}, ${part.longitude}`].filter(Boolean).join(', '), 500)
  return clip(part.caption ?? part.filename, 1000)
}

/* "Stop" in the three languages of the site, and WhatsApp's own button. */
const isStop = (text) => /^\s*(stop( promotions)?|unsubscribe|বন্ধ( করুন| করো| কর)?|बंद( करें| करो| कीजिए)?)[\s.!।]*$/i.test(text)

/*
 * Saves a message once, then runs `tell`, which updates the customer's record.
 * If the second half fails, WhatsApp sends the message again and the unfinished
 * half is done then. At worst it counts as one unread too many.
 */
async function save(doc, tell) {
  try {
    await Message.create({ ...doc, pending: true })
  } catch (err) {
    if (err.code !== 11000) throw err
    if (!(await Message.exists({ waId: doc.waId, pending: true }))) return
  }
  await tell()
  await applyEarly(doc.waId)
  await Message.updateOne({ waId: doc.waId }, { $unset: { pending: 1 } })
}

/* A message was reworded or taken back. When the first wording never reached us,
   gives back the new one, to be saved as if it were the first. */
async function changed(m, business, way) {
  const change = m[m.type] ?? {}
  const waId = change.original_message_id
  if (!waId) return null
  if (m.type === 'revoke') {
    if (business) await notice(waId, { state: 'deleted' }, { business, way })
    return null
  }
  const now = { type: 'text', ...change.message }
  if (!(await Message.exists({ waId }))) return { ...now, id: waId, from: m.from, to: m.to, timestamp: m.timestamp }
  const text = textOf(now)
  const has = await Message.updateOne({ waId, business, way, type: { $ne: 'deleted' }, text: { $ne: text } }, { $set: { text } })
  /* New words the team has not read. */
  if (has.modifiedCount && way === 'in') await Business.updateOne({ _id: business }, { $inc: { unread: 1 } })
  return null
}

async function fromOwner(m, contacts) {
  if (!m.id || m.type === 'reaction') return
  const phone = phoneOf(m.from)
  if (!phone) {
    /* People with a WhatsApp username may write without showing a number, and
       our records go by number. */
    console.warn('[whatsapp] a message came without a phone number. It is only on the phone')
    return
  }
  if (m.type === 'edit' || m.type === 'revoke') {
    const first = await changed(m, (await Business.findOne({ phone }, '_id').lean())?._id, 'in')
    if (!first) return
    m = first
  }
  const { business } = await openRecord(phone, {
    ownerName: clip(contacts?.find((c) => c.wa_id === m.from)?.profile?.name, 80), source: 'whatsapp',
  })
  const _id = business._id
  const at = when(m.timestamp)
  const text = textOf(m)
  await save({ business: _id, waId: m.id, way: 'in', from: 'owner', type: clip(m.type, 20), text, at }, async () => {
    await Business.updateOne({ _id }, { $max: { lastInAt: at, lastMessageAt: at }, $inc: { unread: 1 } })
    /* Their first word to us counts as an enquiry. */
    await Business.updateOne({ _id, source: 'whatsapp', lastEnquiryAt: null }, { $set: { unseen: true, lastEnquiryAt: at } })
    /* "Stop" from someone we had given up on is not a new lead. */
    if (isStop(text)) await Business.updateOne({ _id }, { offersOkAt: null })
    else await Business.updateOne({ _id, stage: 'lost' }, { $set: { stage: 'new', lostReason: '', unseen: true } })
  })
}

/* Typed on the phone. Only kept for people already in our list: the phone is
   also used for chats that are none of this system's business. */
async function fromPhone(m) {
  const phone = phoneOf(m.to)
  const business = phone && await Business.findOne({ phone }, '_id').lean()
  if (!business || !m.id || m.type === 'reaction') return
  if (m.type === 'edit' || m.type === 'revoke') {
    const first = await changed(m, business._id, 'out')
    if (!first) return
    m = first
  }
  const at = when(m.timestamp)
  await save({ business: business._id, waId: m.id, way: 'out', from: 'phone', type: clip(m.type, 20), text: textOf(m), state: 'sent', at }, () =>
    /* Whoever answered on the phone has read what came before. */
    Business.updateOne({ _id: business._id }, { $max: { lastMessageAt: at }, $set: { unread: 0 } }))
}

/* States only move forward: "delivered" may come after "read". */
const BEFORE = { sent: ['sending', 'unsure'], delivered: ['sending', 'unsure', 'sent'], read: ['sending', 'unsure', 'sent', 'delivered'], failed: ['sending', 'unsure', 'sent'] }
function apply(waId, { state, problem }, where = {}) {
  if (state === 'deleted') return Message.updateOne({ ...where, waId }, { $set: { type: 'deleted', text: '' } })
  return Message.updateOne({ ...where, waId, way: 'out', state: { $in: BEFORE[state] } }, { $set: { state, problem: problem || '' } })
}

/* Applies it, or keeps it for a message that is not saved yet. Tried again
   after keeping it, in case the message was saved in between. */
async function notice(waId, what, where) {
  if (!waId || (await apply(waId, what, where)).matchedCount || await Message.exists({ waId })) return
  await EarlyNotice.create({ waId, ...what })
  await apply(waId, what, where)
}

/* Call once a message has its WhatsApp id. */
export async function applyEarly(waId) {
  const early = await EarlyNotice.find({ waId }).sort({ _id: 1 }).lean()
  for (const e of early) await apply(waId, e)
  if (early.length) await EarlyNotice.deleteMany({ _id: { $in: early.map((e) => e._id) } })
}

async function arrived(s) {
  if (!Object.hasOwn(BEFORE, s.status ?? '')) return
  const problem = s.status === 'failed' ? clip(s.errors?.[0]?.error_data?.details ?? s.errors?.[0]?.title, 300) : ''
  await notice(s.id, { state: s.status, problem })
}

/* One that cannot be saved does not hold up the others. The error still goes
   back at the end, so that WhatsApp sends the lot again. */
export async function receive(body) {
  let problem = null
  const each = async (list, take) => {
    for (const x of Array.isArray(list) ? list : []) {
      try {
        await take(x)
      } catch (err) {
        /* A team member's own number is not a customer. */
        if (err.status !== 409) problem ??= err
      }
    }
  }
  for (const entry of body?.entry ?? []) {
    for (const { field, value } of entry.changes ?? []) {
      if (field === 'messages') {
        await each(value?.messages, (m) => fromOwner(m, value.contacts))
        await each(value?.statuses, arrived)
      }
      if (field === 'smb_message_echoes') await each(value?.message_echoes, fromPhone)
      if (field === 'user_preferences') {
        await each(value?.user_preferences, async (p) => {
          const phone = phoneOf(p.wa_id)
          if (p.value === 'stop' && phone) await Business.updateOne({ phone }, { offersOkAt: null })
        })
      }
    }
  }
  if (problem) throw problem
}
