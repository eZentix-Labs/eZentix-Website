import { MEASURES } from '../../models/Measure.js'

/*
 * Messages we may send when an owner has not written in the last 24 hours.
 * WhatsApp has to approve each one first, word for word as written here
 * (WHATSAPP.md). A value may not be empty or hold a line break.
 */
export const TEMPLATES = {
  follow_up: 'Hello {{1}}, this is eZentix about what you asked us. Reply here and we will answer you.',
  monthly_numbers: 'Hello {{1}}, your numbers for {{2}} are ready. {{3}}. See everything at ezentix.com/account',
}
export const fill = (name, values) => TEMPLATES[name].replace(/\{\{(\d)\}\}/g, (_, n) => values[n - 1])

const NAMES = { takehome: 'Take-home', sales: 'Sales', costs: 'Costs', udhaar: 'Udhaar to collect', bill: 'Average bill', orders: 'Orders a day', customers: 'New customers', waste: 'Food thrown away', left: 'Staff who left', calls: 'Calls from Google', reviews: 'Google reviews' }
const say = (m, v) => `${MEASURES[m.key].unit === 'rupees' ? '₹' : ''}${v.toLocaleString('en-IN', { minimumFractionDigits: MEASURES[m.key].unit === 'rupees' && !Number.isInteger(v) ? 2 : 0 })}${MEASURES[m.key].unit === 'percent' ? '%' : ''}`
export const monthName = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', month: 'long', year: 'numeric' })

/* The newest month that has numbers, in one line, or null. */
export function monthlyLine(measures) {
  const month = measures.flatMap((m) => m.readings.map((r) => r.month)).sort().at(-1)
  if (!month) return null
  const parts = measures.flatMap((m) => {
    const now = m.readings.find((r) => r.month === month)
    return now ? [`${NAMES[m.key]} ${say(m, now.value)}, it was ${say(m, m.start.value)} when we started`] : []
  })
  return { month: monthName(month), line: parts.slice(0, 3).join('. ') }
}
