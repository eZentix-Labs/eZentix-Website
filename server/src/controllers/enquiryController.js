import Business from '../models/Business.js'
import Entry from '../models/Entry.js'
import asyncHandler from '../utils/asyncHandler.js'
import { normalisePhone } from '../utils/phone.js'
import { clip, clipDay, clipList, today } from '../utils/text.js'
import { fillBlanks, idFromRef, isKnown, openRecord, saveOnce } from '../services/records.js'
import { alertTeam } from '../services/alerts.js'

const KINDS = ['question', 'booking', 'quote']
const TIMES = ['Morning', 'Afternoon', 'Evening']

/* A day that has not passed, or null: a page left open for a week still
   offers last week. The enquiry itself is kept either way. */
/* Not past next year, or a made-up day would keep the real one out for good. */
const dayAhead = (v) => { const day = clipDay(v); return day && day >= today() && day.slice(0, 4) <= String(+today().slice(0, 4) + 1) ? day : null }

function readForm(body) {
  return {
    kind: KINDS.includes(body.kind) ? body.kind : 'question',
    name: clip(body.name, 80),
    business: clip(body.business, 120),
    type: clip(body.type, 60),
    area: clip(body.area, 80),
    message: clip(body.message, 2000),
    services: clipList(body.services, 20, 100),
    demoDay: dayAhead(body.demoDate),
    demoTime: TIMES.includes(body.demoTime) ? body.demoTime : '',
    offersOk: body.offersOk === true,
  }
}

/*
 * POST /api/enquiries, public. Saves the enquiry, opens an account and a
 * business record for a number we have not met, and tells the team.
 *
 * The answer is the same whether or not we already knew the number, so the
 * form cannot be used to find out who our customers are.
 *
 * The sender has not proved the number is theirs. So for a known number the
 * form goes to the team only, and saying yes to offers counts only when the
 * form opens the record: later it is the owner's to change, signed in. A demo
 * day from such a form is marked, and stays out of the owner's account until
 * the team has spoken to them and written it down.
 */
export const createEnquiry = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {}
  /* A field people never see. Bots fill it in; let them think it worked. */
  if (clip(body.website, 200)) return res.status(201).json({ ok: true })

  const phone = normalisePhone(body.phone)
  if (!phone) return res.status(400).json({ message: 'Please check the phone number. It should have 10 digits' })
  const form = readForm(body)

  const _id = idFromRef(phone, clip(body.ref, 80))
  if (_id && await Entry.exists({ _id })) return res.status(201).json({ ok: true })

  const now = new Date()
  const first = { ownerName: form.name, name: form.business, type: form.type, area: form.area, services: form.services }
  const { user, business, created } = await openRecord(phone, { ...first, source: 'website', offersOkAt: form.offersOk ? now : null })
  const known = isKnown(user, business)
  if (!created && !known) await fillBlanks(user, business, first)

  const set = { lastEnquiryAt: now, unseen: true }
  /* A demo fixed for a day still to come stays; the team sees the new wish in
     the history. For a known number the same goes for one not fixed yet. */
  const waiting = business.demo?.day >= today() && (business.demo.confirmed || known)
  if (form.demoDay && !waiting) set.demo = { day: form.demoDay, time: form.demoTime, confirmed: false, unproven: known }
  await Business.updateOne({ _id: business._id }, { $set: set })
  /* Someone we had given up on has come back. */
  if (!created) await Business.updateOne({ _id: business._id, stage: 'lost' }, { $set: { stage: 'new', lostReason: '' } })

  /* Last, so that a form that broke halfway is done again in full when the
     page tries once more. */
  const fresh = await saveOnce(() => Entry.create({ _id, business: business._id, kind: 'enquiry', form, shared: !known }))

  res.status(201).json({ ok: true })
  if (fresh) alertTeam(phone, form, now).catch((err) => console.error('[alerts]', err))
})
