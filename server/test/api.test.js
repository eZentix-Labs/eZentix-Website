import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { createServer } from 'node:http'
import mongoose from 'mongoose'

/* Needs a MongoDB: TEST_MONGO_URI, or the throwaway one from
   mongodb-memory-server. The test database is wiped. */
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-to-use'
process.env.SHOW_LOGIN_CODES = 'true'
process.env.NO_RATE_LIMITS = 'true'
process.env.WA_APP_SECRET = 'app-secret'
process.env.WA_VERIFY_TOKEN = 'verify-me'

const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/User.js')
const { default: Business } = await import('../src/models/Business.js')
const { default: Entry } = await import('../src/models/Entry.js')
const { default: Measure } = await import('../src/models/Measure.js')
const { default: Message } = await import('../src/models/Message.js')
const { default: Work } = await import('../src/models/Work.js')
const { default: LoginCode } = await import('../src/models/LoginCode.js')
const { default: Bill } = await import('../src/models/Bill.js')
const { makeCode, useCode } = await import('../src/services/loginCodes.js')

let server, base, memory
const call = async (method, path, body, token) => {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, ...(await res.json()) }
}
const signIn = async (phone) => {
  const { testCode } = await call('POST', '/auth/code', { phone })
  return (await call('POST', '/auth/verify', { phone, code: testCode })).token
}
const teamToken = async (email) => (await call('POST', '/auth/team', { email, password: 'a-long-password' })).token

before(async () => {
  let uri = process.env.TEST_MONGO_URI
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server')
    memory = await MongoMemoryServer.create()
    uri = memory.getUri('ezentix-test')
  }
  await mongoose.connect(uri)
  await mongoose.connection.dropDatabase()
  await Promise.all([User, Business, Entry, LoginCode, Measure, Message].map((m) => m.init()))
  await User.create({ name: 'Boss', email: 'boss@example.com', password: 'a-long-password', role: 'admin' })
  await User.create({ name: 'Helper', email: 'helper@example.com', password: 'a-long-password', role: 'staff' })
  server = app.listen(0)
  base = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  server?.close()
  await mongoose.connection.close()
  await memory?.stop()
})

test('an enquiry opens one account however the number is written', async () => {
  for (const phone of ['98765 43210', '+91 98765-43210', '09876543210']) {
    assert.equal((await call('POST', '/enquiries', { phone, name: 'Asha', business: 'Asha Stores' })).status, 201)
  }
  assert.equal(await User.countDocuments({ phone: '919876543210' }), 1)
  const b = await Business.findOne({ phone: '919876543210' })
  assert.equal(b.stage, 'new')
  assert.equal(await Entry.countDocuments({ business: b._id, kind: 'enquiry' }), 3)
})

test('ten enquiries at once still make one record', async () => {
  const all = await Promise.all(Array.from({ length: 10 }, () => call('POST', '/enquiries', { phone: '9000000001' })))
  assert.ok(all.every((r) => r.status === 201))
  assert.equal(await Business.countDocuments({ phone: '919000000001' }), 1)
})

test('a stranger typing a known number cannot change the record', async () => {
  await call('POST', '/enquiries', { phone: '9876543210', name: 'Someone else', business: 'Fake', offersOk: false })
  const b = await Business.findOne({ phone: '919876543210' })
  assert.equal(b.ownerName, 'Asha')
  assert.equal(b.name, 'Asha Stores')
})

test('bad numbers and bots', async () => {
  for (const phone of ['', '12345', '1234567890', { $gt: '' }]) assert.equal((await call('POST', '/enquiries', { phone })).status, 400)
  const n = await Business.countDocuments()
  assert.equal((await call('POST', '/enquiries', { phone: '9111111111', website: 'x' })).status, 201)
  assert.equal(await Business.countDocuments(), n)
})

test('sign in: code works once, wrong codes run out, unknown numbers give nothing away', async () => {
  const phone = '9876543210'
  const { testCode } = await call('POST', '/auth/code', { phone })
  assert.match(testCode, /^\d{6}$/)
  assert.equal((await call('POST', '/auth/code', { phone })).status, 429)
  const ok = await call('POST', '/auth/verify', { phone, code: testCode })
  assert.equal(ok.status, 200)
  assert.equal((await call('POST', '/auth/verify', { phone, code: testCode })).status, 401)
  const acc = await call('GET', '/account', undefined, ok.token)
  assert.equal(acc.name, 'Asha Stores')

  await LoginCode.deleteMany({})
  const second = await call('POST', '/auth/code', { phone })
  const wrong = second.testCode === '000000' ? '000001' : '000000'
  await Promise.all(Array.from({ length: 8 }, () => call('POST', '/auth/verify', { phone, code: wrong })))
  assert.equal((await call('POST', '/auth/verify', { phone, code: second.testCode })).status, 401)

  const stranger = await call('POST', '/auth/code', { phone: '9222222222' })
  assert.deepEqual({ status: stranger.status, ok: stranger.ok, testCode: stranger.testCode }, { status: 200, ok: true, testCode: undefined })
})

test('codes are never shown in production', async () => {
  process.env.NODE_ENV = 'production'
  const res = await call('POST', '/auth/code', { phone: '9000000001' })
  process.env.NODE_ENV = 'test'
  assert.equal(res.status, 503)
  assert.equal(res.testCode, undefined)
})

test('who can see what', async () => {
  const owner = await signIn('9000000001')
  assert.equal((await call('GET', '/crm/businesses', undefined, owner)).status, 403)
  assert.equal((await call('GET', '/crm/businesses')).status, 401)
  const helper = await teamToken('helper@example.com')
  const boss = await teamToken('boss@example.com')
  assert.equal((await call('GET', '/account', undefined, boss)).status, 403)
  assert.equal((await call('GET', '/crm/businesses', undefined, helper)).businesses.length, 0)
  const all = (await call('GET', '/crm/businesses', undefined, boss)).businesses
  assert.equal(all.length, 2)

  const asha = all.find((b) => b.name === 'Asha Stores')
  const path = `/crm/businesses/${asha.id}`
  assert.equal((await call('GET', path, undefined, helper)).status, 404)
  assert.equal((await call('PATCH', path, { stage: 'talking' }, helper)).status, 404)
  assert.equal((await call('POST', '/crm/team', { name: 'x', email: 'x@example.com', password: 'a-long-password', role: 'admin' }, helper)).status, 403)

  const { team } = await call('GET', '/crm/team', undefined, boss)
  await call('PATCH', path, { assignedTo: team.find((p) => p.name === 'Helper').id }, boss)
  assert.equal((await call('GET', path, undefined, helper)).status, 200)
  assert.equal((await call('PATCH', path, { assignedTo: null }, helper)).status, 403)
})

test('a lead becomes a customer, and private notes stay private', async () => {
  const boss = await teamToken('boss@example.com')
  const id = String((await Business.findOne({ phone: '919000000001' }))._id)
  const path = `/crm/businesses/${id}`
  assert.equal((await call('PATCH', path, { stage: 'lost' }, boss)).status, 400)
  assert.equal((await call('PATCH', path, { demo: { day: '2027-02-31', confirmed: true } }, boss)).status, 400)
  const demo = await call('PATCH', path, { demo: { day: '2027-01-05', time: 'Morning', confirmed: true } }, boss)
  assert.equal(demo.business.stage, 'demo')
  await call('POST', `${path}/notes`, { text: 'Haggles a lot' }, boss)
  await call('POST', `${path}/notes`, { text: 'We visit on Tuesday', shared: true }, boss)
  assert.ok((await call('PATCH', path, { stage: 'sold' }, boss)).business.soldAt)

  await LoginCode.deleteMany({})
  const acc = await call('GET', '/account', undefined, await signIn('9000000001'))
  assert.ok(acc.customerSince)
  assert.equal(acc.demo.confirmed, true)
  const text = JSON.stringify(acc)
  assert.ok(text.includes('We visit on Tuesday') && text.includes('Became a customer'))
  assert.ok(!text.includes('Haggles') && !text.includes('assignedTo') && !text.includes('Boss'))
})

test('a lost lead that writes again is new again, a customer stays a customer', async () => {
  const boss = await teamToken('boss@example.com')
  const asha = await Business.findOne({ phone: '919876543210' })
  await call('PATCH', `/crm/businesses/${asha._id}`, { stage: 'lost', lostReason: 'Too costly' }, boss)
  await call('POST', '/enquiries', { phone: '9876543210' })
  await call('POST', '/enquiries', { phone: '9000000001' })
  assert.equal((await Business.findById(asha._id)).stage, 'new')
  assert.equal((await Business.findOne({ phone: '919000000001' })).stage, 'sold')
})

test('a closed team login stops at once', async () => {
  const boss = await teamToken('boss@example.com')
  const helper = await teamToken('helper@example.com')
  const { team } = await call('GET', '/crm/team', undefined, boss)
  const id = team.find((p) => p.name === 'Helper').id
  assert.equal((await call('PATCH', `/crm/team/${id}`, { active: false }, boss)).status, 200)
  assert.equal((await call('GET', '/crm/businesses', undefined, helper)).status, 401)
  assert.equal((await call('PATCH', `/crm/team/${team.find((p) => p.name === 'Boss').id}`, { active: false }, boss)).status, 400)
})

test('adding someone by hand', async () => {
  const boss = await teamToken('boss@example.com')
  const add = await call('POST', '/crm/businesses', { phone: '9333333333', ownerName: 'Ravi', source: 'visit' }, boss)
  assert.equal(add.status, 201)
  assert.equal((await call('POST', '/crm/businesses', { phone: '9333333333' }, boss)).status, 409)
  assert.equal((await call('GET', '/crm/businesses?q=ravi', undefined, boss)).businesses.length, 1)
  assert.equal((await call('GET', '/crm/businesses?q=(', undefined, boss)).businesses.length, 0)
})

test('deleting removes everything, and only an admin can', async () => {
  const boss = await teamToken('boss@example.com')
  const b = await Business.findOne({ phone: '919333333333' })
  const owner = await signIn('9333333333')
  assert.equal((await call('DELETE', `/crm/businesses/${b._id}`, undefined, owner)).status, 403)
  assert.equal((await call('DELETE', `/crm/businesses/${b._id}`, undefined, boss)).status, 200)
  assert.equal(await Entry.countDocuments({ business: b._id }), 0)
  assert.equal(await User.countDocuments({ phone: '919333333333' }), 0)
  assert.equal((await call('GET', '/account', undefined, owner)).status, 401)
})

const findId = async (phone) => String((await Business.findOne({ phone }))._id)

test('services, work and numbers reach the owner; money and bills stay from staff', async () => {
  const boss = await teamToken('boss@example.com')
  const id = await findId('919000000001')
  const path = `/crm/businesses/${id}`
  const made = await call('POST', `${path}/records/services`, { name: 'ezRunner', state: 'running' }, boss)
  assert.equal(made.item.state, 'running')
  assert.ok(made.item.startedOn)
  assert.equal((await call('POST', `${path}/records/services`, { name: ' ' }, boss)).status, 400)
  assert.equal((await call('POST', `${path}/records/__proto__`, { name: 'x' }, boss)).status, 404)
  const work = await call('POST', `${path}/records/work`, { title: 'Menu card', link: 'javascript:alert(1)' }, boss)
  assert.equal(work.item.link, '')
  assert.equal((await call('PATCH', `${path}/records/work/${work.item.id}`, { state: 'done' }, boss)).item.title, 'Menu card')
  await call('POST', `${path}/records/bills`, { title: 'Setup', amount: '12,500', state: 'sent' }, boss)
  await call('POST', `${path}/records/bills`, { title: 'Secret draft', amount: 1 }, boss)
  const m = await call('POST', `${path}/measures`, { key: 'takehome', start: '38,000', month: '2026-01' }, boss)
  assert.equal(m.item.start.value, 38000)
  assert.equal((await call('POST', `${path}/measures`, { key: 'takehome', start: 1, month: '2026-01' }, boss)).status, 409)
  assert.equal((await call('POST', `${path}/measures`, { key: 'constructor', start: 1, month: '2026-01' }, boss)).status, 400)
  await call('POST', `${path}/measures`, { key: 'orders', start: 40, month: '2026-01' }, boss)
  await call('PATCH', `${path}/measures/${m.item.id}`, { month: '2026-03', value: 45000 }, boss)
  const twice = await call('PATCH', `${path}/measures/${m.item.id}`, { month: '2026-03', value: 46000 }, boss)
  assert.deepEqual(twice.item.readings, [{ month: '2026-03', value: 46000 }])
  assert.equal((await call('PATCH', `${path}/measures/${m.item.id}`, { month: '2025-12', value: 1 }, boss)).status, 400)
  assert.equal((await call('PATCH', `${path}/measures/${m.item.id}`, { month: '2999-01', value: 1 }, boss)).status, 400)

  await call('POST', '/crm/team', { name: 'Staff', email: 'staff@example.com', password: 'a-long-password' }, boss)
  const staff = await teamToken('staff@example.com')
  assert.equal((await call('POST', `${path}/records/work`, { title: 'x' }, staff)).status, 404)
  const { team } = await call('GET', '/crm/team', undefined, boss)
  await call('PATCH', path, { assignedTo: team.find((p) => p.name === 'Staff').id }, boss)
  const seen = await call('GET', path, undefined, staff)
  assert.deepEqual(seen.measures.map((x) => x.key), ['orders'])
  assert.deepEqual(seen.bills, [])
  assert.equal((await call('POST', `${path}/records/bills`, { title: 'x', amount: 1 }, staff)).status, 403)
  assert.equal((await call('PATCH', `${path}/measures/${m.item.id}`, { month: '2026-04', value: 1 }, staff)).status, 403)

  await LoginCode.deleteMany({})
  const owner = await signIn('9000000001')
  const acc = await call('GET', '/account', undefined, owner)
  assert.deepEqual(acc.bills.map((x) => x.title), ['Setup'])
  assert.equal(acc.measures[0].key, 'takehome')
  assert.ok(acc.history.some((h) => h.code === 'work_done' && h.data.title === 'Menu card'))
  assert.equal((await call('POST', `/account/measures/${m.item.id}/agree`, { value: 1 }, owner)).status, 409)
  assert.equal((await call('POST', `/account/measures/${m.item.id}/agree`, { value: 38000 }, owner)).status, 200)
  assert.equal((await call('PATCH', `${path}/measures/${m.item.id}`, { start: 10 }, boss)).status, 409)
  assert.equal((await Measure.findById(m.item.id)).start.value, 38000)

  assert.equal((await call('POST', '/account/requests', { text: 'Please add my new branch' }, owner)).status, 201)
  assert.equal((await call('GET', path, undefined, boss)).entries[0].form.message, 'Please add my new branch')
})

test("an owner cannot agree to another owner's number", async () => {
  await LoginCode.deleteMany({})
  const other = await signIn('9876543210')
  const m = await Measure.findOne({ key: 'orders' })
  assert.equal((await call('POST', `/account/measures/${m._id}/agree`, { value: 40 }, other)).status, 409)
})

const hook = async (field, value, secret = 'app-secret') => {
  const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ field, value }] }] })
  const sign = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
  return (await fetch(`${base}/api/whatsapp/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': sign }, body })).status
}
const stamp = () => String(Math.floor(Date.now() / 1000))

test('WhatsApp messages arrive once, and only when signed', async () => {
  const check = await fetch(`${base}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=42`)
  assert.equal(await check.text(), '42')
  const msg = { contacts: [{ wa_id: '919444444444', profile: { name: 'Nila' } }], messages: [{ from: '919444444444', id: 'wamid.1', timestamp: stamp(), type: 'text', text: { body: 'How much?' } }] }
  assert.equal(await hook('messages', msg, 'wrong'), 403)
  assert.equal(await hook('messages', msg), 200)
  assert.equal(await hook('messages', msg), 200)
  const b = await Business.findOne({ phone: '919444444444' })
  assert.deepEqual([b.ownerName, b.source, b.unread, b.unseen], ['Nila', 'whatsapp', 1, true])
  assert.equal(await Message.countDocuments({ business: b._id }), 1)

  await hook('smb_message_echoes', { message_echoes: [{ from: '918436299320', to: '919444444444', id: 'wamid.2', timestamp: stamp(), type: 'text', text: { body: 'Hello Nila' } }] })
  await hook('smb_message_echoes', { message_echoes: [{ from: '918436299320', to: '919555555555', id: 'wamid.3', timestamp: stamp(), type: 'text', text: { body: 'Private chat' } }] })
  assert.equal((await Business.findById(b._id)).unread, 0)
  assert.equal(await Business.countDocuments({ phone: '919555555555' }), 0)
  assert.equal(await Message.countDocuments({ text: 'Private chat' }), 0)
})

test('answering on WhatsApp: only when connected, freely for 24 hours, then the ready message', async () => {
  const boss = await teamToken('boss@example.com')
  const id = await findId('919444444444')
  const path = `/crm/businesses/${id}/messages`
  assert.equal((await call('POST', path, { text: 'Hi' }, boss)).status, 503)

  const sent = []
  let refuse = false
  const meta = createServer((req, res) => {
    let raw = ''
    req.on('data', (d) => { raw += d }).on('end', () => {
      sent.push(JSON.parse(raw))
      res.writeHead(refuse ? 400 : 200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(refuse ? { error: { message: 'Not allowed' } } : { messages: [{ id: `wamid.out${sent.length}` }] }))
    })
  }).listen(0)
  Object.assign(process.env, { WA_TOKEN: 't', WA_PHONE_ID: '5', WA_GRAPH_URL: `http://127.0.0.1:${meta.address().port}` })
  try {
    assert.equal((await call('POST', path, { text: 'We can help' }, boss)).message.state, 'sent')
    assert.equal(sent[0].text.body, 'We can help')
    await hook('messages', { statuses: [{ id: 'wamid.out1', status: 'read' }] })
    await hook('messages', { statuses: [{ id: 'wamid.out1', status: 'delivered' }] })
    assert.equal((await Message.findOne({ waId: 'wamid.out1' })).state, 'read')

    await Business.updateOne({ _id: id }, { lastInAt: new Date(Date.now() - 25 * 36e5) })
    assert.equal((await call('POST', path, { text: 'Hi again' }, boss)).status, 409)
    assert.equal((await call('POST', path, { template: 'follow_up' }, boss)).status, 201)
    assert.equal(sent.at(-1).template.name, 'follow_up')
    refuse = true
    assert.equal((await call('POST', path, { template: 'follow_up' }, boss)).message.problem, 'Not allowed')
    refuse = false
    const numbers = `/crm/businesses/${await findId('919000000001')}/messages`
    const summary = await call('POST', numbers, { template: 'monthly_numbers' }, boss)
    assert.match(summary.message.text, /March 2026 are ready\. Take-home ₹46,000, it was ₹38,000/)

    /* With codes hidden, they go out on WhatsApp, only to numbers we know. */
    process.env.SHOW_LOGIN_CODES = 'false'
    await LoginCode.deleteMany({})
    const n = sent.length
    const known = await call('POST', '/auth/code', { phone: '9444444444' })
    const unknown = await call('POST', '/auth/code', { phone: '9222222223' })
    assert.deepEqual(known, unknown)
    await new Promise((r) => { setTimeout(r, 150) })
    assert.equal(sent.length, n + 1)
    const code = sent.at(-1).template.components[0].parameters[0].text
    assert.equal((await call('POST', '/auth/verify', { phone: '9444444444', code })).status, 200)
  } finally {
    process.env.SHOW_LOGIN_CODES = 'true'
    delete process.env.WA_TOKEN
    meta.close()
  }
})

test('job seekers are kept only when they agree, and go when they ask', async () => {
  const boss = await teamToken('boss@example.com')
  const form = { name: 'Ratan', phone: '9666666666', role: 'Cook or chef', languages: ['Bangla'] }
  assert.equal((await call('POST', '/candidates', form)).status, 400)
  assert.equal((await call('POST', '/candidates', { ...form, consent: true })).status, 201)
  assert.equal((await call('POST', '/candidates', { ...form, consent: true })).status, 201)
  assert.equal((await call('GET', '/crm/candidates')).status, 401)
  const { candidates } = await call('GET', '/crm/candidates', undefined, boss)
  assert.equal(candidates[0].role, 'Cook or chef')
  assert.equal((await call('PATCH', `/crm/candidates/${candidates[0].id}`, { state: 'called' }, boss)).candidate.state, 'called')
  await call('DELETE', `/crm/candidates/${candidates[0].id}`, undefined, boss)
  assert.equal((await call('GET', '/crm/candidates', undefined, boss)).candidates.length, 0)
})

test('deleting a customer takes their services, numbers and messages too', async () => {
  const boss = await teamToken('boss@example.com')
  const id = await findId('919000000001')
  await call('DELETE', `/crm/businesses/${id}`, undefined, boss)
  for (const M of [Work, Measure, Message, Entry]) assert.equal(await M.countDocuments({ business: id }), 0)
})

/* Section F: the public forms. */
const dayFrom = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const fresh = async (phone, form) => { await call('POST', '/enquiries', { phone, ...form }); return Business.findOne({ phone: `91${phone}` }) }

test('the same form sent twice is saved once, even at the same moment', async () => {
  const form = { phone: '9700100001', message: 'Hello', ref: 'one' }
  const all = await Promise.all(Array.from({ length: 5 }, () => call('POST', '/enquiries', form)))
  assert.ok(all.every((r) => r.status === 201))
  await call('POST', '/enquiries', form)
  const b = await Business.findOne({ phone: '919700100001' })
  assert.equal(await Entry.countDocuments({ business: b._id }), 1)
  await call('POST', '/enquiries', { ...form, ref: 'two' })
  assert.equal(await Entry.countDocuments({ business: b._id }), 2)

  const { default: Candidate } = await import('../src/models/Candidate.js')
  const job = { name: 'Ratan', phone: '9700100001', consent: true, ref: 'one' }
  assert.ok((await Promise.all([1, 2, 3].map(() => call('POST', '/candidates', job)))).every((r) => r.status === 201))
  assert.equal(await Candidate.countDocuments({ phone: '919700100001' }), 1)
})

test('offers: yes counts when the form opens the record, never later', async () => {
  assert.ok((await fresh('9700100002', { offersOk: true })).offersOkAt)
  await hook('user_preferences', { user_preferences: [{ wa_id: '919700100002', value: 'stop' }] })
  assert.equal((await fresh('9700100002', { offersOk: true })).offersOkAt, null)
})

test('a later form fills an empty name, but only for a lead who never signed in', async () => {
  await fresh('9700100003', { kind: 'quote', services: ['Menu'] })
  let b = await fresh('9700100003', { name: 'Mita', business: 'Mita Cafe', area: 'Kolkata', services: ['Other'] })
  assert.deepEqual([b.ownerName, b.name, b.area, [...b.services]], ['Mita', 'Mita Cafe', 'Kolkata', ['Menu']])
  assert.equal((await User.findOne({ phone: '919700100003' })).name, 'Mita')
  b = await fresh('9700100003', { name: 'Not Mita' })
  assert.equal(b.ownerName, 'Mita')

  await fresh('9700100004', {})
  await signIn('9700100004')
  assert.equal((await fresh('9700100004', { name: 'Stranger' })).ownerName, '')
})

test('a form with the number of someone who signs in goes to the team only', async () => {
  const phone = '9700100005'
  await fresh(phone, { message: 'Mine', demoDate: dayFrom(2), demoTime: 'Morning' })
  const owner = await signIn(phone)
  const b = await fresh(phone, { message: 'From a stranger', demoDate: dayFrom(4), demoTime: 'Evening' })
  assert.equal(b.demo.day, dayFrom(2))
  assert.equal(b.unseen, true)
  const text = JSON.stringify(await call('GET', '/account', undefined, owner))
  assert.ok(text.includes('Mine') && !text.includes('From a stranger'))
  const seen = await call('GET', `/crm/businesses/${b._id}`, undefined, await teamToken('boss@example.com'))
  assert.equal(seen.entries[0].form.message, 'From a stranger')
  assert.equal(seen.entries[0].shared, false)
})

test('a new booking replaces a demo that is over, not one still to come', async () => {
  const phone = '9700100006'
  const b = await fresh(phone, {})
  await Business.updateOne({ _id: b._id }, { demo: { day: dayFrom(-20), time: 'Morning', confirmed: true } })
  let now = await fresh(phone, { demoDate: dayFrom(3), demoTime: 'Evening' })
  assert.deepEqual([now.demo.day, now.demo.time, now.demo.confirmed], [dayFrom(3), 'Evening', false])
  await Business.updateOne({ _id: b._id }, { 'demo.confirmed': true })
  now = await fresh(phone, { demoDate: dayFrom(5) })
  assert.deepEqual([now.demo.day, now.demo.confirmed], [dayFrom(3), true])
})

test('a day that has passed is not taken, the enquiry is; long text stays whole', async () => {
  const b = await fresh('9700100007', { kind: 'booking', demoDate: dayFrom(-1), message: 'x'.repeat(1800) })
  assert.equal(b.demo.day, null)
  const e = await Entry.findOne({ business: b._id })
  assert.equal(e.form.demoDay, null)
  assert.equal(e.form.message.length, 1800)
})

test('one address: room for a busy shop, mistakes are free, jobs count apart', async () => {
  process.env.NO_RATE_LIMITS = 'false'
  try {
    for (let i = 0; i < 70; i++) assert.equal((await call('POST', '/enquiries', { phone: '1' })).status, 400)
    for (let i = 0; i < 60; i++) assert.equal((await call('POST', '/enquiries', { phone: '9700100008' })).status, 201)
    assert.equal((await call('POST', '/enquiries', { phone: '9700100008' })).status, 429)
    assert.equal((await call('POST', '/candidates', { name: 'Ratan', phone: '9700100008', consent: true })).status, 201)
    for (let i = 0; i < 25; i++) assert.ok(await teamToken('boss@example.com'))
    for (let i = 0; i < 20; i++) assert.equal((await call('POST', '/auth/team', { email: `x${i}@example.com`, password: 'wrong' })).status, 401)
    assert.equal((await call('POST', '/auth/team', { email: 'x@example.com', password: 'wrong' })).status, 429)
  } finally {
    process.env.NO_RATE_LIMITS = 'true'
  }
})

/* ---------- the owner's account (flaws A1, A4, A7, A8, A11, A15) ---------- */
const later = (phone, ms) => LoginCode.collection.updateOne({ phone }, [{ $set: { sentAt: { $subtract: ['$sentAt', ms] }, goodUntil: { $subtract: ['$goodUntil', ms] } } }])

test('asking again sends the same code while it is good, so a stranger cannot spoil it', async () => {
  const phone = '919700200001'
  const first = await makeCode(phone, 'owner')
  await assert.rejects(makeCode(phone, 'stranger'), /Wait a minute/)
  await later(phone, 61e3)
  assert.equal(await makeCode(phone, 'stranger'), first)
  await later(phone, 4 * 60e3)
  assert.equal(await useCode(phone, first, 'owner'), true)
  assert.equal(await useCode(phone, first, 'owner'), false)
  /* Used up: a new one straight away, and a different one. */
  const second = await makeCode(phone, 'owner')
  await later(phone, 5 * 60e3 + 1)
  assert.equal(await useCode(phone, second, 'owner'), false)
})

test("a stranger's wrong guesses do not use up the owner's, and guessing still ends", async () => {
  const phone = '919700200002'
  const code = await makeCode(phone, 'owner')
  const wrong = code === '000000' ? '000001' : '000000'
  for (let i = 0; i < 9; i += 1) assert.equal(await useCode(phone, wrong, 'stranger'), false)
  assert.equal(await useCode(phone, code, 'stranger'), false)
  assert.equal(await useCode(phone, code, 'owner'), true)

  const next = await makeCode(phone, 'owner')
  const bad = next === '000000' ? '000001' : '000000'
  /* The owner types five wrong ones: asking again helps at once. */
  for (let i = 0; i < 5; i += 1) await useCode(phone, bad, 'owner')
  assert.equal(await useCode(phone, next, 'owner'), false)
  assert.equal(await makeCode(phone, 'owner'), next)
  /* Many addresses together: the code dies after 25 tries. */
  await Promise.all(Array.from({ length: 40 }, (_, i) => useCode(phone, bad, `s${i}`)))
  assert.equal(await useCode(phone, next, 'owner'), false)
  assert.equal(await useCode(phone, await makeCode(phone, 'owner'), 'owner'), true)
})

test('paid code messages stop: six a day for one asker, twenty for one number', async () => {
  const phone = '919700200003'
  const ask = async (who) => { await later(phone, 61e3); return makeCode(phone, who) }
  await makeCode(phone, 'a')
  for (let i = 0; i < 5; i += 1) await ask('a')
  await assert.rejects(ask('a'), /number today/)
  const code = await ask('b')
  assert.equal(await useCode(phone, code, 'a'), true)

  const other = '919700200004'
  let sent = 0
  await Promise.all(Array.from({ length: 5 }, () => makeCode(other, 'x').then(() => { sent += 1 }, () => {})))
  assert.equal(sent, 1)
  for (let i = 0; i < 30; i += 1) { await later(other, 61e3); await makeCode(other, `x${i}`).then(() => { sent += 1 }, () => {}) }
  assert.equal(sent, 20)
  /* A day later it starts again, also if MongoDB has not cleaned up yet. */
  await LoginCode.collection.updateOne({ phone: other }, { $set: { expiresAt: new Date(Date.now() - 1000) } })
  assert.match(await makeCode(other, 'x'), /^\d{6}$/)
})

test('customer pages only while the step is Sold, quotes for everyone, yes said once', async () => {
  const boss = await teamToken('boss@example.com')
  const { id } = await call('POST', '/crm/businesses', { phone: '9700200005', ownerName: 'Ila', source: 'visit' }, boss)
  const path = `/crm/businesses/${id}`
  const quote = (await call('POST', `${path}/records/bills`, { kind: 'quote', title: 'Reels', amount: '1,411.28', state: 'sent' }, boss)).item
  const owner = await signIn('9700200005')
  let acc = await call('GET', '/account', undefined, owner)
  assert.deepEqual([acc.customerSince, acc.wroteFirst, acc.bills[0].amount], [null, false, 1411.28])

  assert.equal((await call('POST', '/account/requests', { quote: quote.id, amount: 1 }, owner)).status, 409)
  assert.equal((await call('POST', '/account/requests', { quote: 'x', amount: 1 }, owner)).status, 404)
  assert.equal((await call('POST', '/account/requests', { quote: { $ne: '' }, amount: 1411.28 }, owner)).status, 404)
  for (let i = 0; i < 2; i += 1) assert.equal((await call('POST', '/account/requests', { quote: quote.id, amount: 1411.28 }, owner)).status, 200)
  assert.equal((await Bill.findById(quote.id)).state, 'agreed')
  assert.equal(await Entry.countDocuments({ business: id, code: 'quote_agreed' }), 1)
  const team = await call('GET', path, undefined, boss)
  assert.ok(!JSON.stringify(team.entries).includes('Reels'))

  await call('PATCH', path, { stage: 'sold' }, boss)
  const m = (await call('POST', `${path}/measures`, { key: 'orders', start: 40, month: '2026-01' }, boss)).item
  assert.equal((await call('POST', `/account/measures/${m.id}/agree`, { value: 40, month: '2025-12' }, owner)).status, 409)
  for (let i = 0; i < 2; i += 1) assert.equal((await call('POST', `/account/measures/${m.id}/agree`, { value: 40, month: '2026-01' }, owner)).status, 200)
  assert.equal(await Entry.countDocuments({ business: id, code: 'start_agreed' }), 1)
  acc = await call('GET', '/account', undefined, owner)
  assert.ok(acc.customerSince && acc.history.some((h) => h.code === 'customer'))

  await call('PATCH', path, { stage: 'lost', lostReason: 'Closed' }, boss)
  acc = await call('GET', '/account', undefined, owner)
  assert.equal(acc.customerSince, null)
  assert.ok(acc.history.some((h) => h.code === 'customer'))
  await Business.updateOne({ _id: id }, { soldAt: null })
  acc = await call('GET', '/account', undefined, owner)
  assert.ok(!acc.history.some((h) => h.code === 'customer'))
})

test('a request from the account alerts the team', async () => {
  const got = []
  const real = globalThis.fetch
  const keys = { WHATSAPP_TO: '1', CALLMEBOT_APIKEY: 'k' }
  Object.assign(process.env, keys)
  globalThis.fetch = (url, opts) => (String(url).startsWith(base) ? real(url, opts) : (got.push(decodeURIComponent(String(url) + (opts?.body ?? '')).replaceAll('+', ' ')), Promise.resolve(new Response('ok'))))
  try {
    const owner = await signIn('9700200005')
    assert.equal((await call('POST', '/account/requests', { text: 'The printer has stopped' }, owner)).status, 201)
    await new Promise((r) => { setTimeout(r, 50) })
    assert.ok(got.some((g) => g.includes('The printer has stopped') && g.includes('Ila')), got.join())
  } finally {
    globalThis.fetch = real
    for (const k of Object.keys(keys)) delete process.env[k]
  }
})

/* Section R: the server and its WhatsApp part. */
const { default: EarlyNotice } = await import('../src/models/EarlyNotice.js')
const { makeIndexes } = await import('../src/config/db.js')
const { settingProblems } = await import('../src/config/checkSettings.js')
const { corsOrigin } = await import('../src/config/origins.js')
const { normalisePhone } = await import('../src/utils/phone.js')

const says = (from, id, body, more = {}) => hook('messages', { messages: [{ from, id, timestamp: stamp(), type: 'text', text: { body }, ...more }] })
/* A stand-in for WhatsApp. `answer` decides what it says to each message. */
async function withWhatsApp(answer, run) {
  const door = createServer((req, res) => { req.resume().on('end', () => answer(res)) }).listen(0)
  await new Promise((r) => { door.once('listening', r) })
  Object.assign(process.env, { WA_TOKEN: 't', WA_PHONE_ID: '5', WA_GRAPH_URL: `http://127.0.0.1:${door.address().port}` })
  try { await run() } finally {
    delete process.env.WA_TOKEN
    door.close()
  }
}
const answers = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }

test('R1: staff never read the monthly numbers in the chat or the list', async () => {
  const boss = await teamToken('boss@example.com')
  await User.create({ name: 'Rina', email: 'rina@example.com', password: 'a-long-password', role: 'staff' })
  const rina = await User.findOne({ email: 'rina@example.com' })
  await says('919700300001', 'r1.in', 'Hello')
  const id = await findId('919700300001')
  await Business.updateOne({ _id: id }, { assignedTo: rina._id, soldAt: new Date(), stage: 'sold' })
  await Measure.create({ business: id, key: 'sales', start: { value: 50000, month: '2026-01' }, readings: [{ month: '2026-03', value: 98765 }] })
  await withWhatsApp((res) => answers(res, 200, { messages: [{ id: 'r1.out' }] }), async () => {
    assert.match((await call('POST', `/crm/businesses/${id}/messages`, { template: 'monthly_numbers' }, boss)).message.text, /98,765/)
  })
  const staff = await teamToken('rina@example.com')
  const [chat, list] = [await call('GET', `/crm/businesses/${id}/messages`, undefined, staff), await call('GET', '/crm/chats', undefined, staff)]
  assert.equal(chat.messages.length, 2)
  assert.equal(list.chats.length, 1)
  assert.ok(!/98,765|50,000/.test(JSON.stringify([chat, list])))
  assert.match(JSON.stringify(await call('GET', '/crm/chats', undefined, boss)), /98,765/)
})

test('R2: raw error text never reaches the page', async () => {
  const send = (body) => fetch(`${base}/api/enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
  for (const [body, status] of [['{bad', 400], [JSON.stringify({ phone: { toString: 1 } }), 400], [JSON.stringify({ phone: 'x'.repeat(60000) }), 413]]) {
    const res = await send(body)
    assert.equal(res.status, status)
    assert.doesNotMatch((await res.json()).message, /JSON|token|primitive|entity/i)
  }
  const boss = await teamToken('boss@example.com')
  assert.equal((await call('POST', '/crm/team', { name: 'x', email: 'x@example.com', password: 'short' }, boss)).message, 'Password must be at least 10 characters')
  assert.deepEqual((await call('GET', '/health')).db, true)
})

test('R3: an answer we are not sure about never reads "not sent"', async () => {
  const boss = await teamToken('boss@example.com')
  const id = await findId('919700300001')
  const path = `/crm/businesses/${id}/messages`
  await withWhatsApp((res) => res.destroy(), async () => {
    assert.equal((await call('POST', path, { text: 'Coming' }, boss)).message.state, 'unsure')
  })
  await Message.create({ business: id, way: 'out', from: 'here', text: 'Cut off', state: 'sending', at: new Date(Date.now() - 120000) })
  const { messages } = await call('GET', path, undefined, boss)
  const cut = messages.find((m) => m.text === 'Cut off')
  assert.equal(cut.state, 'unsure')
  assert.match(cut.problem, /before you send it again/)
})

test('R4: an old index is named, and the right ones pass', async () => {
  await makeIndexes()
  await LoginCode.deleteMany({})
  const old = LoginCode.collection
  await old.createIndex({ username: 1 }, { unique: true })
  await assert.rejects(makeIndexes(), /old index "username_1"/)
  await old.dropIndex('username_1')
  await old.dropIndex('phone_1')
  await old.createIndex({ phone: 1 })
  await assert.rejects(makeIndexes(), /old index "phone_1"/)
  await old.dropIndex('phone_1')
  await makeIndexes()
  assert.ok((await old.indexes()).some((x) => x.name === 'phone_1' && x.unique))
})

test('R5 and R6: the live server refuses the example secret and a wrong site address', () => {
  const good = { NODE_ENV: 'production', JWT_SECRET: 'q8Zr2Lx0Vb7TnK4sYw9Hc3Jd6Fg1Mp5A', CLIENT_ORIGIN: 'https://www.ezentix.com' }
  assert.deepEqual(settingProblems(good), [])
  for (const bad of [
    { JWT_SECRET: 'change-this-to-a-long-random-string' }, { JWT_SECRET: 'a'.repeat(40) }, { JWT_SECRET: '' },
    { CLIENT_ORIGIN: '' }, { CLIENT_ORIGIN: 'http://localhost:5173' }, { CLIENT_ORIGIN: 'ezentix' }, { USE_MEMORY_DB: 'true' },
  ]) assert.equal(settingProblems({ ...good, ...bad }).length, 1, JSON.stringify(bad))
  assert.equal(settingProblems({ NODE_ENV: 'development', RENDER: 'true' }).length, 1)
  assert.deepEqual(settingProblems({ NODE_ENV: 'development' }), [])

  const allows = (setting, origin) => { let ok; corsOrigin(setting)(origin, (_, v) => { ok = v }); return ok }
  for (const setting of ['https://www.ezentix.com', 'https://www.ezentix.com/', 'https://ezentix.com', 'ezentix.com', ' HTTPS://Ezentix.com/en , http://localhost:5173']) {
    assert.ok(allows(setting, 'https://www.ezentix.com') && allows(setting, 'https://ezentix.com'), setting)
    assert.equal(allows(setting, 'https://ezentix.com.evil.example'), false)
  }
})

test('R8: long lists say that there is more, and give it', async () => {
  const boss = await teamToken('boss@example.com')
  const id = await findId('919700300001')
  const at = new Date(Date.now() - 36e5)
  await Message.insertMany(Array.from({ length: 205 }, (_, i) => ({ business: id, way: 'in', from: 'owner', text: `Old ${i}`, at })))
  const first = await call('GET', `/crm/businesses/${id}/messages`, undefined, boss)
  assert.deepEqual([first.messages.length, first.more], [200, true])
  const rest = await call('GET', `/crm/businesses/${id}/messages?before=${first.messages[0].id}`, undefined, boss)
  assert.equal(rest.more, false)
  assert.equal(new Set([...first.messages, ...rest.messages].map((m) => m.id)).size, await Message.countDocuments({ business: id }))
  assert.equal((await call('GET', '/crm/chats?skip=1', undefined, boss)).chats.length, (await call('GET', '/crm/chats', undefined, boss)).chats.length - 1)
})

test('R9: stop, edited, deleted, early and half-saved messages', async () => {
  const phone = '919700300002'
  await says(phone, 'r9.1', 'Come at 5')
  const id = await findId(phone)
  await Business.updateOne({ _id: id }, { stage: 'lost', lostReason: 'Too far', unread: 0, offersOkAt: new Date() })
  await says(phone, 'r9.stop', 'বন্ধ করুন।')
  let b = await Business.findById(id)
  assert.deepEqual([b.stage, b.offersOkAt, b.unread], ['lost', null, 1])

  const edit = { type: 'edit', edit: { original_message_id: 'r9.1', message: { type: 'text', text: { body: 'Come at 6' } } } }
  await says(phone, 'r9.2', undefined, edit)
  await says(phone, 'r9.2', undefined, edit)
  assert.equal((await Message.findOne({ waId: 'r9.1' })).text, 'Come at 6')
  assert.equal((await Business.findById(id)).unread, 2)
  await says(phone, 'r9.3', undefined, { type: 'revoke', revoke: { original_message_id: 'r9.1' } })
  const gone = await Message.findOne({ waId: 'r9.1' })
  assert.deepEqual([gone.type, gone.text], ['deleted', ''])
  assert.equal(await Message.countDocuments({ business: id }), 2)

  /* The refusal comes before WhatsApp's answer to us. */
  await withWhatsApp(async (res) => {
    await hook('messages', { statuses: [{ id: 'r9.out', status: 'failed', errors: [{ title: 'No WhatsApp there' }] }] })
    answers(res, 200, { messages: [{ id: 'r9.out' }] })
  }, async () => {
    await call('POST', `/crm/businesses/${id}/messages`, { text: 'Yes' }, await teamToken('boss@example.com'))
  })
  const early = await Message.findOne({ waId: 'r9.out' })
  assert.deepEqual([early.state, early.problem], ['failed', 'No WhatsApp there'])
  assert.equal(await EarlyNotice.countDocuments(), 0)

  /* The database fails between the message and the record. */
  const real = Business.updateOne
  Business.updateOne = () => { throw new Error('lost') }
  assert.equal(await says(phone, 'r9.4', 'Are you there?'), 500)
  Business.updateOne = real
  assert.equal((await Business.findById(id)).stage, 'lost')
  assert.equal(await says(phone, 'r9.4', 'Are you there?'), 200)
  b = await Business.findById(id)
  assert.equal(b.stage, 'new')
  const n = b.unread
  await says(phone, 'r9.4', 'Are you there?')
  assert.equal((await Business.findById(id)).unread, n)
})

test('R11: landlines and Bangla or Hindi digits', async () => {
  for (const [typed, kept] of [
    ['০৯৮৭৬৫৪৩২১০', '919876543210'], ['९८७६५४३२१०', '919876543210'], ['033 2233 4455', '913322334455'], ['3322334455', '913322334455'],
    ['011-2345 6789', '911123456789'], ['+91 098765 43210', '919876543210'], ['+44 20 7946 0958', '442079460958'],
    ['1234567890', null], ['+91 98765 4321', null], ['98765 4321', null], [{}, null],
  ]) assert.equal(normalisePhone(typed), kept, String(typed))
  await says('913322334455', 'r11.1', 'From the shop phone')
  assert.equal(await Message.countDocuments({ business: await findId('913322334455') }), 1)
})

/* ---------- T: team pages and team login ---------- */
const login = (email, password) => call('POST', '/auth/team', { email, password })
const addPhone = async (phone, more, token) => `/crm/businesses/${(await call('POST', '/crm/businesses', { phone, ...more }, token)).id}`

test('T: a new password ends the old sign-ins, and an admin can give one', async () => {
  const boss = await teamToken('boss@example.com')
  const { user } = await call('POST', '/crm/team', { name: 'Tuli', email: 'tuli@example.com', password: 'first-password' }, boss)
  const first = await login('tuli@example.com', 'first-password')
  assert.equal(first.user.mustChange, true)
  assert.equal((await call('POST', '/auth/password', { current: 'wrong-password', password: 'my-own-password' }, first.token)).status, 400)
  assert.equal((await call('POST', '/auth/password', { current: 'first-password', password: 'short' }, first.token)).status, 400)
  const own = await call('POST', '/auth/password', { current: 'first-password', password: 'my-own-password' }, first.token)
  assert.deepEqual([own.status, own.user.mustChange], [200, false])
  assert.equal((await call('GET', '/auth/me', undefined, first.token)).status, 401)
  assert.equal((await call('GET', '/auth/me', undefined, own.token)).status, 200)
  assert.equal((await login('tuli@example.com', 'first-password')).status, 401)

  assert.equal((await call('PATCH', `/crm/team/${user.id}`, { password: 'x'.repeat(12) }, own.token)).status, 403)
  assert.equal((await call('PATCH', `/crm/team/${user.id}`, { password: 'given-by-boss' }, boss)).status, 200)
  assert.equal((await call('GET', '/auth/me', undefined, own.token)).status, 401)
  const again = await login('tuli@example.com', 'given-by-boss')
  assert.equal(again.user.mustChange, true)
  await call('PATCH', `/crm/team/${user.id}`, { active: false }, boss)
  await call('PATCH', `/crm/team/${user.id}`, { active: true }, boss)
  assert.equal((await call('GET', '/auth/me', undefined, again.token)).status, 401)
  assert.equal((await call('POST', '/auth/password', { current: 'x', password: 'y' }, await signIn('9876543210'))).status, 403)
})

test('T: guessing at a team login gets slower, and the right password still works', async () => {
  for (let i = 0; i < 4; i += 1) assert.equal((await login('nobody@example.com', 'guess')).status, 401)
  for (let i = 0; i < 4; i += 1) assert.equal((await login('tuli@example.com', 'guess')).status, 401)
  const from = Date.now()
  assert.equal((await login('tuli@example.com', 'given-by-boss')).status, 200)
  assert.ok(Date.now() - from > 900)
  const quick = Date.now()
  assert.equal((await login('tuli@example.com', 'given-by-boss')).status, 200)
  assert.ok(Date.now() - quick < 900)
  const many = await Promise.all(Array.from({ length: 9 }, () => login('tuli@example.com', 'guess')))
  assert.ok(many.some((r) => r.status === 429))
})

test('T: days that make no sense are not saved', async () => {
  const boss = await teamToken('boss@example.com')
  const path = await addPhone('9700400001', { ownerName: 'Day' }, boss)
  for (const nextCall of ['0002-01-05', dayFrom(-1), '2999-01-01', 'soon']) assert.equal((await call('PATCH', path, { nextCall }, boss)).status, 400, nextCall)
  assert.equal((await call('PATCH', path, { demo: { day: dayFrom(-3), time: 'Morning', confirmed: true } }, boss)).status, 400)
  assert.equal((await call('PATCH', path, { nextCall: dayFrom(0) }, boss)).business.nextCall, dayFrom(0))
})

test('T: the later save does not undo a colleague', async () => {
  const boss = await teamToken('boss@example.com')
  const path = await addPhone('9700400002', { ownerName: 'Uma', area: 'Kolkata' }, boss)
  await call('PATCH', path, { area: 'Bardhaman', before: { area: 'Kolkata' } }, boss)
  assert.equal((await call('PATCH', path, { name: 'Uma Stores', before: { name: '' } }, boss)).business.area, 'Bardhaman')
  const late = await call('PATCH', path, { area: 'Asansol', before: { area: 'Kolkata' } }, boss)
  assert.equal(late.status, 412)
  assert.match(late.message, /Bardhaman/)
  assert.equal((await call('PATCH', path, { stage: 'talking', before: { stage: 'demo' } }, boss)).status, 412)
  assert.equal((await call('PATCH', path, { area: 'Asansol' }, boss)).business.area, 'Asansol')
  assert.ok((await call('GET', path, undefined, boss)).entries.some((e) => e.text === 'Place: Kolkata to Bardhaman'))

  const { item } = await call('POST', `${path}/records/bills`, { title: 'Secret work', amount: 100 }, boss)
  const bill = `${path}/records/bills/${item.id}`
  await call('PATCH', bill, { state: 'sent', before: { state: 'draft' } }, boss)
  assert.equal((await call('PATCH', bill, { amount: '200', before: { amount: '100' } }, boss)).item.state, 'sent')
  assert.equal((await call('PATCH', bill, { amount: '300', before: { amount: '100' } }, boss)).status, 412)
  const m = await call('POST', `${path}/measures`, { key: 'sales', start: 5, month: '2026-01' }, boss)
  const measure = `${path}/measures/${m.item.id}`
  await call('PATCH', measure, { month: '2026-02', value: 6, before: null }, boss)
  assert.equal((await call('PATCH', measure, { month: '2026-02', value: 7, before: null }, boss)).status, 412)
  await call('PATCH', measure, { month: '2026-02', value: 7, before: 6 }, boss)
  await call('DELETE', bill, undefined, boss)
  assert.equal(await Bill.countDocuments({ title: 'Secret work' }), 0)

  /* None of that money reaches staff, in any line. */
  const { team } = await call('GET', '/crm/team', undefined, boss)
  await call('PATCH', path, { assignedTo: team.find((p) => p.name === 'Staff').id }, boss)
  const staff = JSON.stringify(await call('GET', path, undefined, await teamToken('staff@example.com')))
  assert.ok(staff.includes('Uma Stores') && !staff.includes('Secret work') && !staff.includes('sales') && !staff.includes('monthly'))
  assert.ok(JSON.stringify(await call('GET', path, undefined, boss)).includes('Removed: Secret work'))
})

test('T: Sold by mistake can be taken back, and the real day entered', async () => {
  const boss = await teamToken('boss@example.com')
  const path = await addPhone('9700400003', { ownerName: 'Sona' }, boss)
  assert.equal((await call('PATCH', path, { soldOn: '2024-04-01' }, boss)).status, 400)
  await call('PATCH', path, { stage: 'sold' }, boss)
  assert.equal((await call('PATCH', path, { soldOn: dayFrom(2) }, boss)).status, 400)
  const older = await call('PATCH', path, { soldOn: '2024-04-01' }, boss)
  assert.equal(new Date(older.business.soldAt).toISOString().slice(0, 10), '2024-04-01')
  const owner = await signIn('9700400003')
  assert.match((await call('GET', '/account', undefined, owner)).history.find((h) => h.code === 'customer').at, /^2024-04-01/)
  assert.ok((await call('PATCH', path, { stage: 'quote', keepCustomer: true }, boss)).business.soldAt)
  await call('PATCH', path, { stage: 'sold' }, boss)
  assert.equal((await call('PATCH', path, { stage: 'talking' }, boss)).business.soldAt, null)
  const acc = await call('GET', '/account', undefined, owner)
  assert.ok(!acc.customerSince && !acc.history.some((h) => h.code === 'customer'))
})

test('T: a wrong phone number can be put right, by an admin only', async () => {
  const boss = await teamToken('boss@example.com')
  const path = await addPhone('9700400004', { ownerName: 'Wrong' }, boss)
  const wrongPerson = await signIn('9700400004')
  const { team } = await call('GET', '/crm/team', undefined, boss)
  await call('PATCH', path, { assignedTo: team.find((p) => p.name === 'Staff').id }, boss)
  assert.equal((await call('PATCH', path, { phone: '9700400005' }, await teamToken('staff@example.com'))).status, 403)
  assert.equal((await call('PATCH', path, { phone: '9700400003' }, boss)).status, 409)
  assert.equal((await call('PATCH', path, { phone: '12' }, boss)).status, 400)
  assert.equal((await call('PATCH', path, { phone: '97004 00005', before: { phone: '+91 97004 00004' } }, boss)).business.phone, '919700400005')
  assert.equal((await call('GET', '/account', undefined, wrongPerson)).status, 401)
  assert.equal((await call('GET', '/account', undefined, await signIn('9700400005'))).ownerName, 'Wrong')
  assert.equal(await User.countDocuments({ phone: '919700400004' }), 0)
})

test('T: Today and Everyone miss nobody, however long the list', async () => {
  const boss = await teamToken('boss@example.com')
  const old = new Date('2025-01-01')
  const owner = new mongoose.Types.ObjectId()
  await Business.collection.insertMany(Array.from({ length: 700 }, (_, i) => ({
    owner: new mongoose.Types.ObjectId(), phone: `9180000${String(i).padStart(5, '0')}`, ownerName: `Many ${i}`, name: '', type: '', area: '', services: [], stage: 'sold', soldAt: old, assignedTo: owner,
    nextCall: i === 0 ? dayFrom(-2) : null, demo: { day: null, time: '', confirmed: false }, unseen: false, unread: 0, lastEnquiryAt: new Date('2026-12-01'), createdAt: old,
  })))
  await Business.updateOne({ phone: '918000000001' }, { $set: { stage: 'demo', soldAt: null, demo: { day: dayFrom(-5), time: 'Morning', confirmed: true } } })
  await addPhone('9700400006', { ownerName: 'By hand' }, boss)
  const all = await call('GET', '/crm/businesses', undefined, boss)
  assert.equal(all.businesses[0].ownerName, 'By hand')
  assert.deepEqual([all.businesses.length, all.more, all.counts.sold >= 699], [500, true, true])
  assert.equal((await call('GET', '/crm/businesses?stage=demo', undefined, boss)).businesses.length, all.counts.demo)
  assert.equal((await call('GET', '/crm/businesses?show=1000', undefined, boss)).more, false)
  const names = (await call('GET', '/crm/businesses?for=today', undefined, boss)).businesses.map((b) => b.ownerName)
  assert.ok(names.includes('Many 0') && names.includes('Many 1') && !names.includes('Many 2'))
  assert.equal((await call('GET', '/crm/businesses?q=09700400006', undefined, boss)).businesses.length, 1)

  /* An open page looking again by itself leaves the enquiry marked new. */
  const b = await Business.findOne({ phone: '919700400006' })
  await Business.updateOne({ _id: b._id }, { unseen: true })
  assert.equal((await call('GET', `/crm/businesses/${b._id}?again=1`, undefined, boss)).business.unseen, true)
  await call('GET', `/crm/businesses/${b._id}`, undefined, boss)
  assert.equal((await Business.findById(b._id)).unseen, false)

  await call('PATCH', `/crm/businesses/${b._id}`, { assignedTo: null }, boss)
  assert.match((await call('POST', '/crm/businesses', { phone: '9700400006' }, await teamToken('staff@example.com'))).message, /nobody looks after it/)
  await Business.deleteMany({ ownerName: /^Many / })
})

/* Where the parts meet. */
test("a demo asked for on the public form with a customer's number stays out of their account", async () => {
  const boss = await teamToken('boss@example.com')
  await call('POST', '/enquiries', { phone: '9812300001', name: 'Real Owner' })
  const owner = await signIn('9812300001')
  const id = await findId('919812300001')
  await call('POST', '/enquiries', { kind: 'booking', phone: '9812300001', demoDate: dayFrom(3), demoTime: 'Morning' })
  const account = async () => call('GET', '/account', undefined, owner)
  assert.equal((await account()).demo, null)
  assert.equal((await call('GET', `/crm/businesses/${id}`, undefined, boss)).business.demo.day, dayFrom(3))
  /* Turned down by the team: the owner, who never asked, reads nothing. */
  await call('PATCH', `/crm/businesses/${id}`, { demo: null }, boss)
  assert.ok(!(await account()).history.some((h) => h.code?.startsWith('demo')))
  /* Agreed with the owner by phone: now it is theirs to see. */
  await call('POST', '/enquiries', { kind: 'booking', phone: '9812300001', demoDate: dayFrom(4), demoTime: 'Evening' })
  await call('PATCH', `/crm/businesses/${id}`, { demo: { day: dayFrom(4), time: 'Evening', confirmed: true } }, boss)
  const seen = await account()
  assert.equal(seen.demo.day, dayFrom(4))
  assert.ok(seen.history.some((h) => h.code === 'demo_fixed'))
})

test('the monthly numbers go only to someone who is a customer now', async () => {
  const boss = await teamToken('boss@example.com')
  const { id } = await call('POST', '/crm/businesses', { phone: '9812300002' }, boss)
  await call('PATCH', `/crm/businesses/${id}`, { stage: 'sold' }, boss)
  await call('PATCH', `/crm/businesses/${id}`, { stage: 'lost', lostReason: 'Closed the shop' }, boss)
  process.env.WA_TOKEN = 'x'
  process.env.WA_PHONE_ID = '1'
  const res = await call('POST', `/crm/businesses/${id}/messages`, { template: 'monthly_numbers' }, boss)
  delete process.env.WA_TOKEN
  delete process.env.WA_PHONE_ID
  assert.equal(res.status, 400)
})
