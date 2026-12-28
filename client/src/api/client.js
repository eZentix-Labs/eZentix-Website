/*
 * The one place that talks to the API. In development Vite forwards /api to
 * the server; in production VITE_API_URL points at it.
 *
 * Owners and the team sign in separately, so each side keeps its own token.
 */
/* With or without a slash at the end: https://api.example.com/ works too. */
const BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

const memory = {}
const token = (side) => ({
  get: () => { try { return window.localStorage.getItem(`ez.${side}`) } catch { return memory[side] ?? null } },
  set: (v) => { memory[side] = v; try { window.localStorage.setItem(`ez.${side}`, v) } catch { /* private window */ } },
  clear: () => { delete memory[side]; try { window.localStorage.removeItem(`ez.${side}`) } catch { /* private window */ } },
})

async function overNetwork(method, path, body, bearer) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      /* An enquiry must still arrive when WhatsApp opens over the page. */
      keepalive: method === 'POST',
    })
  } catch {
    return { status: 0, data: { message: 'No internet, or our server is not answering. Please try again' } }
  }
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

/* The preview page swaps this for a pretend server. */
let transport = overNetwork
export const setTransport = (fn) => { transport = fn }

/* Who wants to know that the owner's sign-in has run out. */
const waiting = new Set()

async function send(method, path, body, side) {
  const bearer = side && token(side).get()
  const { status, data } = await transport(method, path, body, bearer)
  if (status >= 200 && status < 300) return data
  /* An answer to an older sign-in must not undo a newer one. */
  if (status === 401 && side === 'owner' && token(side).get() === bearer) {
    token(side).clear()
    waiting.forEach((tell) => tell())
  }
  throw Object.assign(new Error(data.message || 'Something went wrong. Please try again'), { status })
}

const keep = (side) => (data) => { token(side).set(data.token); return data.user }

export const enquiries = { send: (form) => send('POST', '/enquiries', form) }
export const candidates = { send: (form) => send('POST', '/candidates', form) }

export const owner = {
  signedIn: () => Boolean(token('owner').get()),
  signOut: () => token('owner').clear(),
  /* Calls `tell` when a sign-in has run out. Gives back a way to stop. */
  onEnded: (tell) => { waiting.add(tell); return () => { waiting.delete(tell) } },
  askCode: (phone) => send('POST', '/auth/code', { phone }),
  signIn: (phone, code) => send('POST', '/auth/verify', { phone, code }).then(keep('owner')),
  account: () => send('GET', '/account', undefined, 'owner'),
  update: (change) => send('PATCH', '/account', change, 'owner'),
  ask: (text) => send('POST', '/account/requests', { text }, 'owner'),
  sayYes: (quote, amount) => send('POST', '/account/requests', { quote, amount }, 'owner'),
  agree: (id, value, month) => send('POST', `/account/measures/${id}/agree`, { value, month }, 'owner'),
}

export const team = {
  signedIn: () => Boolean(token('team').get()),
  signOut: () => token('team').clear(),
  signIn: (email, password) => send('POST', '/auth/team', { email, password }).then(keep('team')),
  me: () => send('GET', '/auth/me', undefined, 'team').then((d) => d.user),
  /* Keeps this device signed in with the new password. */
  changePassword: (current, password) => send('POST', '/auth/password', { current, password }, 'team').then(keep('team')),
  resetPassword: (id, password) => send('PATCH', `/crm/team/${id}`, { password }, 'team'),
  /* ask: { q, stage, show } or { for: 'today' } */
  list: (ask = {}) => send('GET', `/crm/businesses?${new URLSearchParams(Object.entries(ask).filter(([, v]) => v))}`, undefined, 'team'),
  add: (form) => send('POST', '/crm/businesses', form, 'team'),
  open: (id, again) => send('GET', `/crm/businesses/${id}${again ? '?again=1' : ''}`, undefined, 'team'),
  change: (id, change) => send('PATCH', `/crm/businesses/${id}`, change, 'team'),
  remove: (id) => send('DELETE', `/crm/businesses/${id}`, undefined, 'team'),
  note: (id, text, shared) => send('POST', `/crm/businesses/${id}/notes`, { text, shared }, 'team'),
  addItem: (id, kind, form) => send('POST', `/crm/businesses/${id}/records/${kind}`, form, 'team'),
  changeItem: (id, kind, item, form) => send('PATCH', `/crm/businesses/${id}/records/${kind}/${item}`, form, 'team'),
  removeItem: (id, kind, item) => send('DELETE', `/crm/businesses/${id}/records/${kind}/${item}`, undefined, 'team'),
  addMeasure: (id, form) => send('POST', `/crm/businesses/${id}/measures`, form, 'team'),
  changeMeasure: (id, item, form) => send('PATCH', `/crm/businesses/${id}/measures/${item}`, form, 'team'),
  removeMeasure: (id, item) => send('DELETE', `/crm/businesses/${id}/measures/${item}`, undefined, 'team'),
  chats: () => send('GET', '/crm/chats', undefined, 'team'),
  messages: (id) => send('GET', `/crm/businesses/${id}/messages`, undefined, 'team'),
  write: (id, message) => send('POST', `/crm/businesses/${id}/messages`, message, 'team').then((d) => d.message),
  candidates: () => send('GET', '/crm/candidates', undefined, 'team'),
  changeCandidate: (id, change) => send('PATCH', `/crm/candidates/${id}`, change, 'team'),
  removeCandidate: (id) => send('DELETE', `/crm/candidates/${id}`, undefined, 'team'),
  people: () => send('GET', '/crm/team', undefined, 'team').then((d) => d.team),
  addPerson: (form) => send('POST', '/crm/team', form, 'team'),
  setActive: (id, active) => send('PATCH', `/crm/team/${id}`, { active }, 'team'),
}
