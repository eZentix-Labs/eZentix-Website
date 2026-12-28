import mongoose from 'mongoose'
import Candidate, { CANDIDATE_STATES } from '../models/Candidate.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'
import { normalisePhone } from '../utils/phone.js'
import { clip, clipList } from '../utils/text.js'
import { idFromRef, saveOnce } from '../services/records.js'

const FIELDS = { role: 60, years: 40, lastJob: 200, area: 200, pay: 60, start: 40, about: 1000 }
const show = (c) => ({ id: c._id, name: c.name, phone: c.phone, languages: c.languages, state: c.state, note: c.note, at: c.createdAt, ...Object.fromEntries(Object.keys(FIELDS).map((k) => [k, c[k]])) })

/* POST /api/candidates, public. Nothing is kept unless they agreed. */
export const addCandidate = asyncHandler(async (req, res) => {
  const f = req.body && typeof req.body === 'object' ? req.body : {}
  if (clip(f.website, 200)) return res.status(201).json({ ok: true })
  const phone = normalisePhone(f.phone)
  const name = clip(f.name, 80)
  if (!name) throw httpError(400, 'Please write your name')
  if (!phone) throw httpError(400, 'Please check the phone number. It should have 10 digits')
  if (f.consent !== true) throw httpError(400, 'We can only keep your details if you say yes')
  await saveOnce(() => Candidate.create({
    _id: idFromRef(phone, clip(f.ref, 80)), name, phone, languages: clipList(f.languages, 10, 30), consentAt: new Date(),
    ...Object.fromEntries(Object.entries(FIELDS).map(([k, max]) => [k, clip(f[k], max)])),
  }))
  return res.status(201).json({ ok: true })
})

/* GET /api/crm/candidates */
export const listCandidates = asyncHandler(async (req, res) => {
  const rows = await Candidate.find().sort({ createdAt: -1 }).limit(501).lean()
  res.json({ candidates: rows.slice(0, 500).map(show), more: rows.length > 500 })
})

/* PATCH /api/crm/candidates/:id { state, note } */
export const changeCandidate = asyncHandler(async (req, res) => {
  const set = {}
  if (CANDIDATE_STATES.includes(req.body?.state)) set.state = req.body.state
  if (typeof req.body?.note === 'string') set.note = clip(req.body.note, 1000)
  const c = mongoose.isValidObjectId(req.params.id) && await Candidate.findByIdAndUpdate(req.params.id, { $set: set }, { returnDocument: 'after' })
  if (!c) throw httpError(404, 'Not found')
  res.json({ candidate: show(c) })
})

/* DELETE /api/crm/candidates/:id, when they ask us to. Every form this
   number has sent goes, not only the one on screen. */
export const deleteCandidate = asyncHandler(async (req, res) => {
  const c = mongoose.isValidObjectId(req.params.id) && await Candidate.findById(req.params.id)
  if (!c) throw httpError(404, 'Not found')
  await Candidate.deleteMany({ phone: c.phone })
  res.json({ ok: true })
})
