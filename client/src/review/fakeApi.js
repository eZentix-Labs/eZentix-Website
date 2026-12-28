/*
 * A pretend server for the private preview page only: made-up people, kept in
 * memory, nothing leaves the browser. It answers like server/src does, so the
 * real screens run unchanged. The real rules live in the server.
 */
import { addDays, addMonths, amountWords, dayOf, monthWords, phoneWords, stageName } from '../team/words'
import { measureName } from '../account/strings'
import { UNITS } from './units'

const ago = (hours) => new Date(Date.now() - hours * 36e5).toISOString()
const today = dayOf()
let n = 100
const id = () => String(++n)
const BOSS = { id: '1', role: 'admin', name: 'Admin', email: 'admin@example.com', active: true }

/* A made-up customer, 14 months in. */
function customer() {
  const month0 = addMonths(today.slice(0, 7), -14)
  const on = (m, d) => `${addMonths(month0, m)}-${d}`
  const at = (m, d) => `${on(m, d)}T06:30:00.000Z`
  const before = addMonths(month0, -1)
  const m = (key, start, values, agreed = true) => ({ id: id(), key, ...UNITS[key], source: key === 'left' ? 'owner' : 'zenos', start: { value: start, month: before }, agreed, readings: values.map((value, i) => ({ month: addMonths(month0, i), value })) })
  const w = (title, d, service, text = '', state = 'done') => ({ id: id(), title, day: d, service, text, state, link: '' })
  const sv = (name, pillar, state, startedOn, note = '') => ({ id: id(), name, pillar, state, startedOn, note })
  const change = (d, code, data, text) => ({ id: id(), kind: 'change', code, data, text, form: null, byName: 'Admin', shared: true, at: d })
  return {
    createdAt: at(-1, '18'), soldAt: at(0, '04'), lastEnquiryAt: at(-1, '18'),
    bought: [sv('Zen OS Growth', 'platform', 'running', on(0, '08')), sv('Training staff', 'people', 'done', on(1, '02'), 'All 9 people trained.'), sv('Google page', 'prosper', 'running', on(5, '03')), sv('ezRunner', 'platform', 'waiting', null, 'Your own delivery app. We start with your menu.')],
    work: [w('Menu and photos for ezRunner', null, 'ezRunner', '', 'doing'), w('Festival menu on Google', on(12, '20'), 'Google page'), w('Second kitchen screen', on(9, '11'), 'Zen OS Growth', 'Tandoor orders no longer wait behind the rest.'), w('Google page set right', on(5, '09'), 'Google page', 'Right phone, right hours and 30 new photos.'), w('Weekly stock count started', on(3, '06'), 'Zen OS Growth', 'You found out what was being thrown away.'), w('Whole staff trained in one day', on(1, '02'), 'Training staff'), w('Billing moved from notebook to Zen OS', on(0, '10'), 'Zen OS Growth')],
    measures: [
      m('takehome', 38000, [37000, 39500, 41000, 44500, 43000, 47000, 49500, 48000, 52000, 54500, 53000, 57500, 63000, 61000]),
      m('sales', 310000, [305000, 318000, 326000, 341000, 338000, 352000, 361000, 349000, 372000, 384000, 379000, 398000, 431000, 415000]),
      m('waste', 9, [9, 8.5, 8, 6.5, 6, 5.5, 5, 5.2, 4.8, 4.5, 4.4, 4.1, 4.3, 4]),
      m('calls', 14, [14, 15, 13, 16, 18, 31, 38, 41, 44, 52, 49, 57, 71, 66], false),
    ],
    bills: [
      { id: id(), kind: 'quote', number: '', title: 'Festival reels', amount: 15000, state: 'sent', day: addDays(today, -4), dueOn: null, paidOn: null, link: '' },
      { id: id(), kind: 'bill', number: 'EZ-0114', title: 'Zen OS Growth, this month', amount: 2356, state: 'sent', day: addDays(today, -6), dueOn: addDays(today, 4), paidOn: null, link: '' },
      { id: id(), kind: 'bill', number: 'EZ-0102', title: 'Zen OS Growth, last month', amount: 2356, state: 'paid', day: addDays(today, -36), dueOn: addDays(today, -26), paidOn: addDays(today, -30), link: '' },
    ],
    chat: [{ id: id(), way: 'in', from: 'owner', type: 'text', text: 'When will the delivery app be ready?', state: '', problem: '', byName: '', at: ago(3) }],
    entries: [
      change(at(12, '20'), 'work_done', { title: 'Festival menu on Google' }, 'Done: Festival menu on Google'), change(at(5, '03'), 'service_running', { name: 'Google page' }, 'Google page: started'),
      change(at(1, '02'), 'work_done', { title: 'Whole staff trained in one day' }, 'Done: Whole staff trained in one day'), change(at(0, '08'), 'service_running', { name: 'Zen OS Growth' }, 'Zen OS Growth: started'), change(at(0, '04'), 'customer', null, 'Became a customer'),
      { id: id(), kind: 'enquiry', text: '', byName: '', shared: true, at: at(-1, '18'), form: { kind: 'quote', name: 'Meera Sen', business: 'Sen Family Restaurant', type: '', area: '', message: '', services: ['Billing', 'Kitchen display'] } },
    ],
  }
}

function start() {
  const team = [BOSS, { id: '2', role: 'staff', name: 'Riya', email: 'riya@example.com', active: true }]
  const make = (hours, b, entries) => ({
    id: id(), ownerName: '', name: '', type: '', area: '', stage: 'new', lostReason: '', soldAt: null, source: 'website', services: [],
    assignedTo: null, nextCall: null, demo: null, offersOk: false, unseen: false, lastEnquiryAt: ago(hours), createdAt: ago(hours), signedInOnce: false,
    unread: 0, lastInAt: null, bought: [], work: [], measures: [], bills: [], chat: [],
    entries: entries.map((e) => ({ id: id(), text: '', form: null, byName: '', shared: false, ...e })), ...b,
  })
  const form = (kind, more) => ({ kind: 'enquiry', shared: true, form: { kind, name: '', business: '', type: '', area: '', message: '', services: [], ...more } })
  const riya = { id: '2', name: 'Riya' }
  const list = [
    make(2, { phone: '919830011223', ownerName: 'Sumitra Pal', name: 'Pal Medical Hall', type: 'Clinic', area: 'Purba Bardhaman', unseen: true, demo: { day: addDays(today, 2), time: 'Morning', confirmed: false } },
      [{ ...form('booking', { name: 'Sumitra Pal', business: 'Pal Medical Hall', area: 'Purba Bardhaman', demoDay: addDays(today, 2), demoTime: 'Morning' }), at: ago(2) }]),
    make(50, { phone: '919830044556', ownerName: 'Rafiq Mondal', name: 'Mondal Traders', type: 'Trader', area: 'Paschim Bardhaman', stage: 'talking', nextCall: addDays(today, -1), assignedTo: riya, services: ['Stock and bills'] },
      [{ kind: 'note', text: 'Keeps udhaar in three notebooks. Wants to see it on the phone first.', byName: 'Riya', at: ago(26) }, { kind: 'change', text: 'New to Talking', byName: 'Riya', at: ago(26) }, { ...form('question', { name: 'Rafiq Mondal', business: 'Mondal Traders', message: 'I cannot tell who owes me how much' }), at: ago(50) }]),
    make(120, { phone: '919830077889', ownerName: 'Anita Ghosh', name: 'Ghosh Sweets', type: 'Sweet shop', area: 'Shantiniketan', stage: 'demo', demo: { day: addDays(today, 1), time: 'Afternoon', confirmed: true }, nextCall: today, assignedTo: riya },
      [{ kind: 'change', text: `Demo fixed for ${addDays(today, 1)}, afternoon`, byName: 'Riya', shared: true, at: ago(70) }, { ...form('booking', { name: 'Anita Ghosh', business: 'Ghosh Sweets', demoDay: addDays(today, 1), demoTime: 'Afternoon' }), at: ago(120) }]),
    make(300, { phone: '919830099001', ownerName: 'Bikash Dey', name: 'Dey Garage', type: 'Workshop', area: 'Kolkata', stage: 'quote', nextCall: addDays(today, 3), source: 'referral', services: ['Two helpers', 'Job cards'] },
      [{ kind: 'change', text: 'Talking to Quote sent', byName: 'Admin', at: ago(90) }]),
    make(2600, { phone: '919830022334', ownerName: 'Meera Sen', name: 'Sen Family Restaurant', type: 'Restaurant', area: 'Purba Bardhaman', stage: 'sold', soldAt: ago(2200), services: ['Zen OS Growth', 'Staff training'], offersOk: true, signedInOnce: true, assignedTo: { id: '1', name: 'Admin' } },
      [{ kind: 'note', text: 'Whole staff trained in one day. Checklists are on the kitchen wall.', byName: 'Admin', shared: true, at: ago(2000) }, { kind: 'change', text: 'Became a customer', byName: 'Admin', shared: true, at: ago(2200) }, { ...form('quote', { name: 'Meera Sen', business: 'Sen Family Restaurant', services: ['Billing', 'Kitchen display'] }), at: ago(2600) }]),
    make(900, { phone: '919830055667', ownerName: 'Tapan Roy', name: 'Roy Hardware', type: 'Shop', area: 'Kolkata', stage: 'lost', lostReason: 'Closing the shop next month' }, [{ kind: 'change', text: 'Talking to Lost: Closing the shop next month', byName: 'Riya', at: ago(500) }]),
  ]
  Object.assign(list[4], customer())
  const said = (hours, way, text, more) => ({ id: id(), way, from: way === 'in' ? 'owner' : 'here', type: 'text', text, state: way === 'in' ? '' : 'read', problem: '', byName: way === 'in' ? '' : 'Riya', at: ago(hours), ...more })
  Object.assign(list[1], { unread: 1, chat: [said(27, 'in', 'Dada, can it show who has not paid me for two months?'), said(26.5, 'out', 'Yes. I will show you on your own list of names.'), said(26, 'out', 'See you at the shop tomorrow at 11.', { from: 'phone', byName: '' }), said(1, 'in', 'Ok. Bring the price also')] })
  Object.assign(list[2], { chat: [said(80, 'in', '', { type: 'image' }), said(79, 'out', 'Got the photo of your counter. Thank you.')] })
  const jobs = [
    { id: id(), name: 'Ratan Bauri', phone: '919830012121', role: 'Cook or chef', years: '3 to 5 years', lastJob: 'A hotel kitchen in Kolkata', area: 'Panagarh, up to 20 km', languages: ['Bangla', 'Hindi'], pay: '18,000', start: 'Within a week', about: 'I can do Chinese and tandoor', state: 'new', note: '', at: ago(5) },
    { id: id(), name: 'Pinki Das', phone: '919830034343', role: 'Waiter or service', years: 'I am new', lastJob: 'First job', area: 'Kolkata', languages: ['Bangla'], pay: '11,000', start: 'Tomorrow', about: '', state: 'called', note: 'Good to talk to. Send to a cafe first', at: ago(70) },
  ]
  return { list, team, jobs, codes: {} }
}

let db = start()
export const keepAcrossUpdates = () => ({ db, n })
export const bringBack = (saved) => { if (saved?.db) { db = saved.db; n = saved.n } }

/* The same numbers as the server's utils/phone.js, Indian ones only. */
const phoneOf = (v) => {
  const d = String(v ?? '').replace(/[\u0966-\u096f\u09e6-\u09ef]/g, (c) => String(c.charCodeAt(0) % 16 - 6)).replace(/\D/g, '')
  if (/^[2-9]\d{9}$/.test(d)) return `91${d}`
  return /^(0|910?)[1-9]\d{9}$/.test(d) ? `91${d.slice(-10)}` : null
}
const no = (status, message) => ({ status, data: { message } })
const ok = (data = { ok: true }) => ({ status: 200, data: JSON.parse(JSON.stringify(data)) })
const BAD_PHONE = 'Please check the phone number. It should have 10 digits'
/* The same form sent twice counts once, as on the server. */
const refs = new Set()
const again = (phone, ref) => { const k = `${phone} ${ref}`; const seen = Boolean(ref) && refs.has(k); refs.add(k); return seen }
const listeners = new Set()
export const onEnquiry = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const log = (b, text, shared = false, kind = 'change', code = '', data = null) => b.entries.unshift({ id: id(), kind, text, code, data, form: null, byName: BOSS.name, shared, at: ago(0) })
const byTime = (b) => [...b.entries].sort((x, y) => y.at.localeCompare(x.at))
const bare = ({ entries, bought, work, measures, bills, chat, ...b }) => b
const num = (v) => Number(String(v).replace(/[,\s₹]/g, ''))
const SAY = { waiting: 'about to start', running: 'started', paused: 'paused', done: 'finished' }

/* The same check as the server: 412 when a field is no longer what the page
   showed. */
const plain = (b) => ({
  phone: phoneWords(b.phone), ownerName: b.ownerName, name: b.name, type: b.type, area: b.area, services: b.services.join(', '), stage: b.stage, nextCall: b.nextCall ?? '',
  demo: b.demo ? [b.demo.day, b.demo.time, b.demo.confirmed].join(' ') : '', assignedTo: String(b.assignedTo?.id ?? ''), soldOn: b.soldAt ? dayOf(b.soldAt) : '',
})
const clash = (now, before = {}) => {
  const k = Object.keys(before).find((x) => x in now && String(now[x] ?? '') !== String(before[x] ?? ''))
  return k && no(412, `This was changed while you had it open. Now it is “${now[k] ?? ''}”. If yours is right, save again`)
}
const monthly = (b) => {
  const month = b.measures.flatMap((m) => m.readings.map((r) => r.month)).sort().at(-1)
  if (b.stage !== 'sold' || !month) return ''
  const line = b.measures.flatMap((m) => { const r = m.readings.find((x) => x.month === month); return r ? [`${measureName(m.key)} ${amountWords(r.value, m.unit)}, it was ${amountWords(m.start.value, m.unit)} when we started`] : [] }).slice(0, 3).join('. ')
  return `Hello ${b.ownerName || b.name || 'there'}, your numbers for ${monthWords(month)} are ready. ${line}. See everything at ezentix.com/account`
}
const activeAt = (b) => [b.lastEnquiryAt, b.createdAt, b.chat.at(-1)?.at].filter(Boolean).sort().at(-1)
const needsUs = (b) => b.stage !== 'lost' && (b.unseen || b.unread > 0 || b.stage === 'new' || (b.nextCall && b.nextCall <= dayOf())
  || (b.demo && (b.demo.day >= dayOf() || ['talking', 'demo'].includes(b.stage))) || (!b.assignedTo && b.stage !== 'sold'))

const byDay = (list) => [...list].sort((x, y) => (y.day ?? '').localeCompare(x.day ?? ''))

function customerPart(method, body, [, bid, what, kind, item]) {
  const b = db.list.find((x) => x.id === bid)
  if (!b) return no(404, 'Not found')
  if (what === 'messages') {
    const last = b.chat.filter((m) => m.way === 'in').at(-1)
    if (method === 'GET') { b.unread = 0; return ok({ ready: true, canWrite: Boolean(last) && Date.now() - Date.parse(last.at) < 864e5, messages: b.chat }) }
    let text = body.text
    if (body.template === 'follow_up') text = `Hello ${b.ownerName || 'there'}, this is eZentix about what you asked us. Reply here and we will answer you.`
    if (body.template === 'monthly_numbers') {
      text = monthly(b)
      if (!text) return no(400, 'Write down a month of numbers first')
    }
    const message = { id: id(), way: 'out', from: 'here', type: 'text', text, state: 'sent', problem: '', byName: BOSS.name, at: ago(0) }
    b.chat.push(message)
    return ok({ message })
  }
  if (what === 'measures') {
    if (method === 'DELETE') { b.measures = b.measures.filter((m) => m.id !== item); return ok() }
    const value = num(body.value ?? body.start)
    if (body.value !== null && !Number.isFinite(value)) return no(400, 'Write the amount as a number')
    if (method === 'POST') { b.measures.push({ id: id(), key: body.key, ...UNITS[body.key], source: body.source, start: { value, month: body.month }, agreed: false, readings: [] }); return ok() }
    const m = b.measures.find((x) => x.id === item)
    const there = body.start !== undefined ? m.start.value : m.readings.find((r) => r.month === body.month)?.value ?? null
    if (body.before !== undefined && body.before !== there) return no(412, `This number was changed while you had this open. Now it is “${there ?? ''}”. If yours is right, save again`)
    if (body.start !== undefined) { m.start.value = value; return ok() }
    m.readings = [...m.readings.filter((r) => r.month !== body.month), ...(body.value === null ? [] : [{ month: body.month, value }])].sort((x, y) => x.month.localeCompare(y.month))
    return ok()
  }
  const key = kind === 'services' ? 'bought' : kind
  if (method === 'DELETE') { b[key] = b[key].filter((x) => x.id !== item); return ok() }
  const was = b[key].find((x) => x.id === item)
  const { before, ...typed } = body
  const wrong = was && clash(was, before)
  if (wrong) return wrong
  const now = { note: '', text: '', service: '', number: '', link: '', dueOn: null, paidOn: null, startedOn: null, ...was, ...typed, id: item ?? id() }
  for (const k of ['day', 'startedOn', 'dueOn', 'paidOn']) now[k] = now[k] || null
  if (kind === 'bills') { now.amount = num(now.amount); if (!Number.isFinite(now.amount)) return no(400, 'Write the amount as a number'); now.day ??= today; if (now.state === 'paid') now.paidOn ??= today }
  if (kind === 'services' && now.state === 'running') now.startedOn ??= today
  if (kind === 'work' && now.state === 'done') now.day ??= today
  b[key] = was ? b[key].map((x) => (x === was ? now : x)) : [...b[key], now]
  if (kind === 'services' && now.state !== was?.state) log(b, `${now.name}: ${SAY[now.state]}`, true, 'change', `service_${now.state}`, { name: now.name })
  if (kind === 'work' && now.state === 'done' && was?.state !== 'done') log(b, `Done: ${now.title}`, true, 'change', 'work_done', { title: now.title })
  return ok()
}

export default async function fakeApi(method, path, body = {}, bearer) {
  await new Promise((r) => setTimeout(r, 160))
  const [route, query] = path.split('?')
  const is = (m, r) => method === m && route === r

  if (is('POST', '/enquiries')) {
    const phone = phoneOf(body.phone)
    if (!phone) return no(400, BAD_PHONE)
    if (again(phone, body.ref)) return ok()
    let b = db.list.find((x) => x.phone === phone)
    if (!b) {
      b = { id: id(), phone, ownerName: body.name || '', name: body.business || '', type: body.type || '', area: body.area || '', stage: 'new', lostReason: '', soldAt: null, source: 'website', services: body.services || [], assignedTo: null, nextCall: null, demo: null, offersOk: body.offersOk === true, createdAt: ago(0), signedInOnce: false, unread: 0, bought: [], work: [], measures: [], bills: [], chat: [], entries: [] }
      db.list.push(b)
    }
    const known = b.signedInOnce || Boolean(b.soldAt)
    if (!known) for (const [k, v] of Object.entries({ ownerName: body.name, name: body.business, type: body.type, area: body.area, services: body.services })) if (v?.length && !b[k].length) b[k] = v
    const f = { kind: body.kind, name: body.name || '', business: body.business || '', type: body.type || '', area: body.area || '', message: body.message || '', services: body.services || [], demoDay: body.demoDate >= dayOf() ? body.demoDate : null, demoTime: body.demoTime }
    b.entries.unshift({ id: id(), kind: 'enquiry', text: '', form: f, byName: '', shared: !known, at: ago(0) })
    Object.assign(b, { unseen: true, lastEnquiryAt: ago(0) })
    if (f.demoDay && !(b.demo?.day >= dayOf() && (b.demo.confirmed || known))) b.demo = { day: f.demoDay, time: f.demoTime, confirmed: false, unproven: known }
    if (b.stage === 'lost') Object.assign(b, { stage: 'new', lostReason: '' })
    listeners.forEach((fn) => fn(phone))
    return ok()
  }
  if (is('POST', '/candidates')) {
    const phone = phoneOf(body.phone)
    if (!phone) return no(400, BAD_PHONE)
    const { ref, consent, website, ...c } = body
    if (!again(phone, ref)) db.jobs.unshift({ ...c, id: id(), phone, state: 'new', note: '', at: ago(0) })
    return ok()
  }
  if (is('POST', '/auth/code')) {
    const phone = phoneOf(body.phone)
    if (!phone) return no(400, BAD_PHONE)
    const known = db.list.some((b) => b.phone === phone)
    db.codes[phone] ??= String(Math.floor(1e5 + Math.random() * 9e5))
    return ok({ ok: true, ...(known ? { testCode: db.codes[phone] } : {}) })
  }
  if (is('POST', '/auth/verify')) {
    const phone = phoneOf(body.phone)
    const b = db.list.find((x) => x.phone === phone)
    if (!b || !db.codes[phone] || db.codes[phone] !== String(body.code).replace(/\D/g, '')) return no(401, 'That code is wrong or too old. Check it, or ask for a new one')
    delete db.codes[phone]
    b.signedInOnce = true
    return ok({ token: `owner-${phone}`, user: { role: 'customer', phone } })
  }
  if (is('POST', '/auth/team')) return ok({ token: 'team', user: BOSS })

  if (route.startsWith('/account/')) {
    const b = db.list.find((x) => `owner-${x.phone}` === bearer)
    if (!b) return no(401, 'Please sign in again')
    const agree = route.match(/^\/account\/measures\/(\w+)\/agree$/)
    if (agree) {
      const m = b.measures.find((x) => x.id === agree[1])
      if (!m || m.start.value !== body.value || m.start.month !== body.month) return no(409, 'This number has changed. Please look again')
      if (m.agreed) return ok()
      m.agreed = true
      log(b, `Agreed with the starting number: ${m.key}`, true, 'change', 'start_agreed', { key: m.key })
      return ok()
    }
    if (body.quote !== undefined) {
      const q = b.bills.find((x) => x.id === body.quote && x.kind === 'quote' && x.amount === body.amount && ['sent', 'agreed'].includes(x.state))
      if (!q) return no(409, 'This quote has changed. Please look again')
      if (q.state === 'agreed') return ok()
      q.state = 'agreed'
      log(b, 'Said yes to a quote', true, 'change', 'quote_agreed', { title: q.title })
      Object.assign(b, { unseen: true, lastEnquiryAt: ago(0) })
      return ok()
    }
    b.entries.unshift({ id: id(), kind: 'enquiry', text: '', form: { kind: 'request', message: body.text, services: [] }, byName: '', shared: true, at: ago(0) })
    Object.assign(b, { unseen: true, lastEnquiryAt: ago(0) })
    return ok()
  }
  if (route === '/account') {
    const b = db.list.find((x) => `owner-${x.phone}` === bearer)
    if (!b) return no(401, 'Please sign in again')
    if (method === 'PATCH') { b.offersOk = body.offersOk; return ok() }
    return ok({ ownerName: b.ownerName, name: b.name, phone: b.phone, area: b.area, customerSince: b.stage === 'sold' ? b.soldAt : null, demo: b.demo?.unproven ? null : b.demo, services: b.services, offersOk: b.offersOk, since: b.createdAt, wroteFirst: ['website', 'whatsapp'].includes(b.source),
      bought: b.bought, work: byDay(b.work), measures: b.measures, bills: byDay(b.bills).filter((x) => !['draft', 'cancelled'].includes(x.state)),
      history: byTime(b).filter((e) => e.shared && (e.code !== 'customer' || b.stage === 'sold' || b.soldAt)).map(({ id: i, kind, at, text, form, code, data }) => ({ id: i, kind, at, text, form, code, data })) })
  }

  if (bearer !== 'team') return no(401, 'Please sign in')
  if (is('GET', '/auth/me')) return ok({ user: BOSS })
  if (is('POST', '/auth/password')) return body.password?.length >= 10 ? ok({ token: 'team', user: BOSS }) : no(400, 'Password must be at least 10 characters')
  if (is('GET', '/crm/team')) return ok({ team: db.team })
  if (is('POST', '/crm/team')) { db.team.push({ id: id(), name: body.name, email: body.email, role: body.role, active: true, mustChange: true }); return ok() }
  if (is('GET', '/crm/businesses')) {
    const ask = new URLSearchParams(query)
    const q = ask.get('q')?.toLowerCase() ?? ''
    const digits = q.replace(/\D/g, '').replace(/^0+/, '')
    const found = db.list.filter((b) => (ask.get('for') !== 'today' || needsUs(b))).filter((b) => [b.name, b.ownerName, b.area].some((v) => v.toLowerCase().includes(q)) || (digits.length > 2 && b.phone.includes(digits)))
    const counts = {}
    for (const b of found) counts[b.stage] = (counts[b.stage] ?? 0) + 1
    const rows = found.filter((b) => !ask.get('stage') || b.stage === ask.get('stage'))
    return ok({ businesses: rows.sort((x, y) => activeAt(y).localeCompare(activeAt(x))).map((b) => ({ ...bare(b), lastInAt: b.chat.filter((m) => m.way === 'in').at(-1)?.at ?? null })), more: false, counts })
  }
  if (is('POST', '/crm/businesses')) {
    const phone = phoneOf(body.phone)
    if (!phone) return no(400, BAD_PHONE)
    if (db.list.some((b) => b.phone === phone)) return no(409, 'This number is already in the list')
    const b = { ...body, id: id(), phone, stage: 'new', lostReason: '', soldAt: null, services: [], assignedTo: { id: '1', name: 'Admin' }, nextCall: null, demo: null, offersOk: false, unseen: false, lastEnquiryAt: null, createdAt: ago(0), signedInOnce: false, unread: 0, bought: [], work: [], measures: [], bills: [], chat: [], entries: [] }
    log(b, 'Added by hand')
    db.list.push(b)
    return ok({ id: b.id })
  }
  const person = route.match(/^\/crm\/team\/(\w+)$/)
  if (person) { Object.assign(db.team.find((p) => p.id === person[1]), typeof body.active === 'boolean' ? { active: body.active } : { mustChange: true }); return ok() }

  if (is('GET', '/crm/chats')) {
    const rows = db.list.filter((b) => b.chat.length).map((b) => ({ id: b.id, name: b.name, ownerName: b.ownerName, phone: b.phone, unread: b.unread, at: b.chat.at(-1).at, last: b.chat.at(-1) }))
    return ok({ ready: true, chats: rows.sort((x, y) => y.at.localeCompare(x.at)) })
  }
  if (is('GET', '/crm/candidates')) return ok({ candidates: db.jobs, more: false })
  const job = route.match(/^\/crm\/candidates\/(\w+)$/)
  if (job) { if (method === 'DELETE') db.jobs = db.jobs.filter((c) => c.id !== job[1]); else Object.assign(db.jobs.find((c) => c.id === job[1]), body); return ok() }
  const part = route.match(/^\/crm\/businesses\/(\w+)\/(messages|measures|records\/(\w+))(?:\/(\w+))?$/)
  if (part) return customerPart(method, body, part)

  const [, bid, notes] = route.match(/^\/crm\/businesses\/(\w+)(\/notes)?$/) ?? []
  const b = db.list.find((x) => x.id === bid)
  if (!b) return no(404, 'Not found')
  if (notes) { log(b, body.text, body.shared, 'note'); return ok() }
  if (method === 'DELETE') { db.list = db.list.filter((x) => x !== b); return ok() }
  if (method === 'GET') {
    if (!query) b.unseen = false
    return ok({ business: bare(b), monthly: monthly(b), entries: byTime(b).map((e) => ({ ...e, key: e.data?.key ?? '' })), bought: b.bought, work: byDay(b.work), measures: b.measures, bills: byDay(b.bills) })
  }

  const { stage, lostReason, demo, demoDone, nextCall, assignedTo, soldOn, keepCustomer, phone, before, ...rest } = body
  const wrong = clash(plain(b), before)
  if (wrong) return wrong
  if (nextCall && nextCall < dayOf()) return no(400, 'Pick a day for the call, from today onwards')
  if (phone !== undefined) {
    const p = phoneOf(phone)
    if (!p) return no(400, BAD_PHONE)
    if (db.list.some((x) => x !== b && x.phone === p)) return no(409, 'This number is already in use for someone else')
    log(b, `Phone number: ${phoneWords(b.phone)} to ${phoneWords(p)}`)
    b.phone = p
  }
  if (Object.keys(rest).length) log(b, 'Details changed')
  Object.assign(b, rest)
  if (soldOn) { b.soldAt = `${soldOn}T06:30:00.000Z`; log(b, `Customer since: ${soldOn}`); const line = b.entries.find((e) => e.code === 'customer' && e.shared); if (line) line.at = b.soldAt }
  if (nextCall !== undefined) { b.nextCall = nextCall; log(b, nextCall ? `Next call set for ${nextCall}` : 'Next call cleared') }
  if (demo !== undefined) { b.demo = demo; if (demoDone) log(b, 'Demo done'); else log(b, demo ? `Demo fixed for ${demo.day}, ${demo.time.toLowerCase()}` : 'Demo cancelled', true, 'change', demo ? 'demo_fixed' : 'demo_cancelled', demo) }
  if (assignedTo !== undefined) { const p = db.team.find((x) => x.id === assignedTo); b.assignedTo = p ? { id: p.id, name: p.name } : null; log(b, p ? `Given to ${p.name}` : 'Given to nobody') }
  const to = stage ?? (demo && ['new', 'talking'].includes(b.stage) ? 'demo' : undefined)
  if (to && to !== b.stage) {
    log(b, `${stageName(b.stage)} to ${stageName(to)}${to === 'lost' ? `: ${lostReason}` : ''}`)
    if (b.soldAt && ['sold', 'lost'].includes(b.stage) && !['sold', 'lost'].includes(to) && !keepCustomer) { b.soldAt = null; b.entries.forEach((e) => { if (e.code === 'customer') e.shared = false }); log(b, 'Marked Sold by mistake, taken back') }
    Object.assign(b, { stage: to, lostReason: to === 'lost' ? lostReason : '' })
    if (to === 'sold' && !b.soldAt) { b.soldAt = ago(0); log(b, 'Became a customer', true, 'change', 'customer') }
  }
  return ok({ business: bare(b) })
}
