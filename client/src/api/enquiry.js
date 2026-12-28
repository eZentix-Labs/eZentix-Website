import { enquiries } from './client'

/*
 * Saves what a visitor filled in, and opens their account. Used by every form
 * on the public pages:
 *
 *   saveEnquiry({ kind: 'booking' | 'quote' | 'question', name, business, type,
 *     phone, area, message, services: [], demoDate: 'YYYY-MM-DD',
 *     demoTime: 'Morning', offersOk: false, ref })
 *
 * Only phone is required. The same `ref` sent twice is saved once. Never throws: { ok: true } or
 * { ok: false, status, message }; status is 0 when the server did not answer.
 */
export async function saveEnquiry(form) {
  try {
    await enquiries.send(form)
    return { ok: true }
  } catch (err) {
    return { ok: false, status: err.status, message: err.message }
  }
}

/* The same check the server makes for Indian numbers, for use while typing. */
export const phoneLooksRight = (v) => {
  const d = String(v).replace(/\D/g, '').replace(/^(0|91)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(d) || (String(v).trim().startsWith('+') && !d.startsWith('91') && d.length >= 8)
}
