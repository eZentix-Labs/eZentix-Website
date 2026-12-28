import { createHash } from 'node:crypto'
import User from '../models/User.js'
import Business from '../models/Business.js'
import httpError from '../utils/httpError.js'

/* MongoDB may refuse one of two inserts racing for the same number. The
   other one won, so the second attempt finds it. */
async function onceMore(run) {
  try {
    return await run()
  } catch (err) {
    if (err.code !== 11000) throw err
    return run()
  }
}

/*
 * Finds the account and business for a phone number, or opens them. `first`
 * fills a new record only: nothing sent to the public form may replace what a
 * record already says, because the sender has not proved the number is theirs.
 */
export async function openRecord(phone, first) {
  const user = await onceMore(() =>
    User.findOneAndUpdate(
      { phone },
      { $setOnInsert: { phone, role: 'customer', name: first.ownerName } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ))
  if (user.role !== 'customer') throw httpError(409, 'That number belongs to a team member')

  let created = false
  const business = await onceMore(async () => {
    const res = await Business.findOneAndUpdate(
      { phone },
      { $setOnInsert: { ...first, phone, owner: user._id } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, includeResultMetadata: true },
    )
    created = !res.lastErrorObject.updatedExisting
    return res.value
  })
  return { user, business, created }
}

/* A number is known once its owner has signed in or bought from us. Until
   then the record is only what the forms and we ourselves have written. */
export const isKnown = (user, business) => Boolean(user.verifiedAt || business.soldAt || business.stage === 'sold')

/*
 * Someone who first asked only for a price has no name yet; their next form
 * may bring it. Fills what is still empty and never replaces anything. Only
 * for a number that is not known.
 */
export async function fillBlanks(user, business, { services = [], ...first }) {
  const still = { _id: business._id, stage: { $ne: 'sold' }, soldAt: null }
  const jobs = Object.entries(first).filter(([, v]) => v).map(([k, v]) => Business.updateOne({ ...still, [k]: '' }, { $set: { [k]: v } }))
  if (services.length) jobs.push(Business.updateOne({ ...still, services: { $size: 0 } }, { $set: { services } }))
  if (first.ownerName) jobs.push(User.updateOne({ _id: user._id, verifiedAt: null, name: '' }, { $set: { name: first.ownerName } }))
  await Promise.all(jobs)
}

/*
 * The page gives every form a `ref` and sends the same one again when it
 * tries twice. Made into the id of what we save, the database itself refuses
 * the second copy, even when both arrive together. No ref, no such check.
 */
export const idFromRef = (phone, ref) => (ref ? createHash('sha256').update(`${phone} ${ref}`).digest('hex').slice(0, 24) : undefined)

/* Runs a save made with such an id. False when it was saved before. */
export async function saveOnce(run) {
  try {
    await run()
    return true
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?._id) return false
    throw err
  }
}
