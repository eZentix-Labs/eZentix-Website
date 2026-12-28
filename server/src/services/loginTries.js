/*
 * Slows down guessing at one team login, whoever is asking and from wherever.
 * Nobody is ever locked out: the right password always works, at worst a few
 * seconds late. Counts live in this process, like the limits per address.
 */
const FREE = 3
const LONGEST = 5000
const FORGET = 15 * 60 * 1000
const MAX_WAITING = 5

const wrong = new Map()
const lines = new Map()
const rest = (ms) => new Promise((r) => { setTimeout(r, ms) })

function waitFor(key) {
  const w = wrong.get(key)
  if (!w || Date.now() - w.at > FORGET) return 0
  return w.n < FREE ? 0 : Math.min(500 * 2 ** (w.n - FREE), LONGEST)
}
function count(key) {
  const old = wrong.get(key)
  const n = old && Date.now() - old.at <= FORGET ? old.n + 1 : 1
  wrong.delete(key)
  wrong.set(key, { n, at: Date.now() })
  if (wrong.size > 5000) wrong.delete(wrong.keys().next().value)
}
export const forgetTries = (key) => wrong.delete(key)

/* Runs `check` after the wait this login has earned. Tries from one address
   go one after another, so sending many at once does not help. Returns what
   `check` returns, or 'busy' when too many are already waiting. */
export async function tryLogin(key, from, check) {
  const id = `${key} ${from}`
  const line = lines.get(id) ?? { last: Promise.resolve(), waiting: 0 }
  if (line.waiting >= MAX_WAITING) return 'busy'
  lines.set(id, line)
  line.waiting += 1
  const turn = line.last.then(async () => {
    await rest(waitFor(key))
    const right = await check()
    if (right) forgetTries(key)
    else count(key)
    return right
  })
  line.last = turn.catch(() => {})
  try {
    return await turn
  } finally {
    line.waiting -= 1
    if (!line.waiting) lines.delete(id)
  }
}
