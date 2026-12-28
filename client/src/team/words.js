/* Words and dates shared by the owner's account and the team's side. */
export const STAGES = [
  ['new', 'New'], ['talking', 'Talking'], ['demo', 'Demo booked'], ['quote', 'Quote sent'], ['sold', 'Sold'], ['lost', 'Lost'],
]
export const stageName = (id) => STAGES.find(([s]) => s === id)?.[1] ?? id
export const SOURCES = [['phone', 'They called'], ['whatsapp', 'WhatsApp'], ['visit', 'We met'], ['referral', 'Someone sent them']]
export const sourceName = (id) => (id === 'website' ? 'Website' : SOURCES.find(([s]) => s === id)?.[1] ?? id)
export const TIMES = ['Morning', 'Afternoon', 'Evening']

/* A day is YYYY-MM-DD in Indian time. */
export const dayOf = (d = new Date()) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
export function dayWords(day) {
  if (!day) return ''
  const today = dayOf()
  if (day === today) return 'Today'
  if (day === addDays(today, 1)) return 'Tomorrow'
  if (day === addDays(today, -1)) return 'Yesterday'
  const year = day.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', ...year })
}
/* The same inside a sentence. */
export const dayInText = (day) => dayWords(day).replace(/^(Today|Tomorrow|Yesterday)$/, (w) => w.toLowerCase())
/* History lines are written by the server with plain days in them. Only a real
   day standing alone is changed: a bill number like 2026-27-0012 stays. */
const isDay = (s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s) }
export const withDays = (text, say = dayInText) =>
  text.replace(/(^|[^\w/-])(\d{4}-\d{2}-\d{2})(?![\w/-])/g, (all, before, day) => (isDay(day) ? `${before}${say(day)}` : all))
export const timeWords = (at) => `${dayWords(dayOf(at))}, ${new Date(at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}`
export const phoneWords = (p) => (/^91\d{10}$/.test(p) ? `+91 ${p.slice(2, 7)} ${p.slice(7)}` : `+${p}`)
export const titleOf = (b) => b.name || b.ownerName || phoneWords(b.phone)

/* A month is YYYY-MM. */
export const addMonths = (month, n) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}
export const monthWords = (month, locale = 'en-IN', style = 'long') =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString(locale, { timeZone: 'UTC', month: style, year: 'numeric' })
/* The numbers we can follow, in the order they are shown. */
export const MEASURE_KEYS = ['takehome', 'sales', 'costs', 'udhaar', 'bill', 'orders', 'customers', 'waste', 'left', 'calls', 'reviews']
/* Rupees show their paise only when there are any: 2,000 but 1,411.28. */
export const amountWords = (value, unit) => {
  const size = Math.round(Math.abs(value) * 100) / 100
  const paise = unit === 'rupees' && !Number.isInteger(size) ? 2 : 0
  const n = size.toLocaleString('en-IN', { minimumFractionDigits: paise, maximumFractionDigits: unit === 'percent' ? 1 : paise })
  return `${value < 0 ? '−' : ''}${unit === 'rupees' ? '₹' : ''}${n}${unit === 'percent' ? '%' : ''}`
}
