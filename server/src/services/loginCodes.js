import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import LoginCode from '../models/LoginCode.js'
import httpError from '../utils/httpError.js'
import { waReady } from './whatsapp/send.js'

/*
 * Sign-in codes for owners.
 *
 * They go out on WhatsApp once it is connected (WHATSAPP.md). For trying
 * things out, SHOW_LOGIN_CODES=true hands the code back in the response
 * instead. That would let anyone into any account, so it is ignored in
 * production, where without WhatsApp sign-in simply is not open.
 */
const LIVES_MS = 5 * 60 * 1000
const WAIT_MS = 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
/* Codes typed in, for one code: by one asker, and by everyone together. */
const MAX_TRIES = 5
const MAX_TRIES_ALL = 25
/* Each one is a paid message. By one asker, and by everyone together. */
const MAX_SENDS = 6
const MAX_SENDS_ALL = 20

/* The account page knows these two sentences by heart (client/src/account/problems.js). */
const JUST_SENT = 'We just made a code for this number. Wait a minute, then ask again'
const NO_MORE_TODAY = 'Too many codes for this number today. Please send us a WhatsApp instead'

const keyed = (text) => createHmac('sha256', process.env.JWT_SECRET).update(text).digest()
const codeFrom = (phone, salt) => String(keyed(`code:${phone}:${salt}`).readUIntBE(0, 6) % 1_000_000).padStart(6, '0')
/* An internet address is only ever kept as this short mark. */
const markOf = (asker) => keyed(`asker:${asker}`).toString('hex').slice(0, 16)

export const showsCodes = () => process.env.SHOW_LOGIN_CODES === 'true' && process.env.NODE_ENV !== 'production'
export const canSend = () => showsCodes() || waReady()

/*
 * The code to send. While one is still good, asking again gives the same one
 * with five more minutes. So whichever message the owner reads is right, even
 * when someone else keeps asking for their number.
 *
 * `asker` is the internet address, if known. With it, a stranger uses up their
 * own tries and requests, not the owner's.
 */
export async function makeCode(phone, asker = '') {
  const now = Date.now()
  const who = markOf(asker)
  const was = await LoginCode.findOne({ phone, expiresAt: { $gt: new Date(now) } }).lean()

  const spent = Boolean(was) && (!was.salt || was.tries >= MAX_TRIES_ALL)
  const triedOut = (was?.triesBy?.[who] ?? 0) >= MAX_TRIES
  if (was && !spent && !triedOut && was.sentAt.getTime() > now - WAIT_MS) throw httpError(429, JUST_SENT)
  if (was && (was.sends >= MAX_SENDS_ALL || (asker && (was.sendsBy?.[who] ?? 0) >= MAX_SENDS))) throw httpError(429, NO_MORE_TODAY)

  const same = was && !spent && was.goodUntil.getTime() > now
  const salt = same ? was.salt : randomBytes(16).toString('hex')
  const next = {
    salt,
    goodUntil: new Date(now + LIVES_MS),
    sentAt: new Date(now),
    ...(same ? { [`triesBy.${who}`]: 0 } : { tries: 0, triesBy: {} }),
    [`sendsBy.${who}`]: (was?.sendsBy?.[who] ?? 0) + 1,
  }
  try {
    /* MongoDB may take a minute to delete an old record, so one that has run
       out is replaced here. */
    if (!was) {
      await LoginCode.deleteOne({ phone, expiresAt: { $lte: new Date(now) } })
      await LoginCode.create({ phone, salt, goodUntil: next.goodUntil, sentAt: next.sentAt, sends: 1, sendsBy: { [who]: 1 }, expiresAt: new Date(now + DAY_MS) })
    } else {
      const res = await LoginCode.updateOne({ _id: was._id, turn: was.turn }, { $set: next, $inc: { turn: 1, sends: 1 } })
      if (!res.modifiedCount) throw httpError(429, JUST_SENT)
    }
  } catch (err) {
    if (err.code === 11000) throw httpError(429, JUST_SENT)
    throw err
  }
  return codeFrom(phone, salt)
}

/* True once, for the right code. Counting the try and reading the code happen
   in one step, so guesses sent together cannot slip past the limit. */
export async function useCode(phone, code, asker = '') {
  const by = `triesBy.${markOf(asker)}`
  const live = await LoginCode.findOneAndUpdate(
    { phone, salt: { $ne: '' }, goodUntil: { $gt: new Date() }, tries: { $lt: MAX_TRIES_ALL }, [by]: { $not: { $gte: MAX_TRIES } } },
    { $inc: { tries: 1, [by]: 1 } },
    { returnDocument: 'after' },
  )
  if (!live || !timingSafeEqual(Buffer.from(codeFrom(phone, live.salt)), Buffer.from(code))) return false
  /* The owner is in, so what strangers used up today no longer counts. */
  const res = await LoginCode.updateOne({ _id: live._id, salt: live.salt }, { $set: { salt: '', tries: 0, triesBy: {}, sends: 0, sendsBy: {} }, $inc: { turn: 1 } })
  return res.modifiedCount === 1
}
