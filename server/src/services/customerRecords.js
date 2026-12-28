import Bill, { BILL_KINDS, BILL_STATES } from '../models/Bill.js'
import Measure, { MEASURES, NUMBER_SOURCES } from '../models/Measure.js'
import Service, { PILLARS, SERVICE_STATES } from '../models/Service.js'
import Work, { WORK_STATES } from '../models/Work.js'
import httpError from '../utils/httpError.js'
import { clip, clipDay, clipLink, clipMonth, today } from '../utils/text.js'

/*
 * What we keep for a customer besides the history: services, work, numbers
 * and bills. Each kind says how to read what was typed, how to show it, and
 * which changes the owner should hear about.
 */
const oneOf = (list, v, otherwise) => (list.includes(v) ? v : otherwise)
const need = (v, message) => { if (v === null || v === '') throw httpError(400, message); return v }
const day = (v, message) => (v ? need(clipDay(v), message) : null)

/* Numbers and rupees, typed as 45000 or 45,000. */
export function amount(v) {
  const s = typeof v === 'number' ? String(v) : clip(v, 20).replace(/[,\s₹]/g, '')
  if (!/^-?\d+(\.\d+)?$/.test(s) || Math.abs(Number(s)) > 1e12) throw httpError(400, 'Write the amount as a number')
  return Math.round(Number(s) * 100) / 100
}

export const KINDS = {
  services: {
    Model: Service,
    sort: { createdAt: 1 },
    read: (f) => ({
      name: need(clip(f.name, 100), 'Which service is it?'),
      pillar: oneOf(PILLARS, f.pillar, 'platform'),
      state: oneOf(SERVICE_STATES, f.state, 'waiting'),
      startedOn: day(f.startedOn, 'Check the start day') ?? (f.state === 'running' ? today() : null),
      note: clip(f.note, 300),
    }),
    show: (s) => ({ id: s._id, name: s.name, pillar: s.pillar, state: s.state, startedOn: s.startedOn, note: s.note }),
    news: (now, was) => now.state !== was?.state && { code: `service_${now.state}`, data: { name: now.name }, text: `${now.name}: ${{ waiting: 'about to start', running: 'started', paused: 'paused', done: 'finished' }[now.state]}` },
  },
  work: {
    Model: Work,
    sort: { day: -1, createdAt: -1 },
    read: (f) => ({
      title: need(clip(f.title, 140), 'What is the work?'),
      text: clip(f.text, 600),
      service: clip(f.service, 100),
      state: oneOf(WORK_STATES, f.state, 'next'),
      day: day(f.day, 'Check the day') ?? (f.state === 'done' ? today() : null),
      link: clipLink(f.link),
    }),
    show: (w) => ({ id: w._id, title: w.title, text: w.text, service: w.service, state: w.state, day: w.day, link: w.link }),
    news: (now, was) => now.state === 'done' && was?.state !== 'done' && { code: 'work_done', data: { title: now.title }, text: `Done: ${now.title}` },
  },
  bills: {
    Model: Bill,
    adminOnly: true,
    sort: { day: -1, createdAt: -1 },
    read: (f) => {
      const value = amount(f.amount)
      if (value < 0) throw httpError(400, 'The amount cannot be less than zero')
      const state = oneOf(BILL_STATES, f.state, 'draft')
      return {
        kind: oneOf(BILL_KINDS, f.kind, 'bill'),
        number: clip(f.number, 40),
        title: need(clip(f.title, 140), 'What is it for?'),
        amount: value,
        state,
        day: day(f.day, 'Check the day') ?? today(),
        dueOn: day(f.dueOn, 'Check the last day to pay'),
        paidOn: state === 'paid' ? day(f.paidOn, 'Check the day it was paid') ?? today() : null,
        link: clipLink(f.link),
      }
    },
    show: (b) => ({ id: b._id, kind: b.kind, number: b.number, title: b.title, amount: b.amount, state: b.state, day: b.day, dueOn: b.dueOn, paidOn: b.paidOn, link: b.link }),
    news: () => null,
  },
}

export const showMeasure = (m) => ({
  id: m._id, key: m.key, ...MEASURES[m.key], source: m.source,
  start: { value: m.start.value, month: m.start.month }, agreed: Boolean(m.agreedAt),
  readings: [...m.readings].sort((a, b) => a.month.localeCompare(b.month)).map((r) => ({ month: r.month, value: r.value })),
})
export const readSource = (v) => oneOf(NUMBER_SOURCES, v, 'owner')
export const readMonth = (v) => {
  const m = need(clipMonth(v), 'Pick a month')
  if (m > today().slice(0, 7)) throw httpError(400, 'That month has not come yet')
  return m
}

const ORDER = Object.keys(MEASURES)
const byOrder = (a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)

/* Everything for one business. `money: false` leaves out what only admins
   and the owner may see. */
export async function recordsOf(businessId, { money }) {
  const list = (kind) => KINDS[kind].Model.find({ business: businessId }).sort(KINDS[kind].sort).limit(500).lean()
  const [services, work, measures, bills] = await Promise.all([
    list('services'), list('work'), Measure.find({ business: businessId }).lean(), money ? list('bills') : [],
  ])
  return {
    bought: services.map(KINDS.services.show),
    work: work.map(KINDS.work.show),
    measures: measures.sort(byOrder).map(showMeasure).filter((m) => money || !m.money),
    bills: bills.map(KINDS.bills.show),
  }
}

export const removeRecordsOf = (businessId) =>
  Promise.all([Service, Work, Measure, Bill].map((M) => M.deleteMany({ business: businessId })))
