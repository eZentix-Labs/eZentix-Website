/* Trims and caps anything a stranger can type. */
export const clip = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '')
export const clipList = (v, count, max) =>
  (Array.isArray(v) ? v : []).slice(0, count).map((x) => clip(x, max)).filter(Boolean)
/* For putting typed text inside a RegExp search. */
export const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/* A real calendar day written YYYY-MM-DD, or null. */
export function clipDay(v) {
  const s = clip(v, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s) ? s : null
}

export const clipMonth = (v) => (clipDay(`${clip(v, 7)}-01`) ? clip(v, 7) : null)

/* A web address we are willing to show as a link, or ''. */
export function clipLink(v) {
  const s = clip(v, 500)
  try {
    return new URL(s).protocol === 'https:' ? s : ''
  } catch {
    return ''
  }
}
/* Today and this month in Indian time. */
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
