/* Bangla and Hindi digits as 0 to 9, everything else as it was. */
export const plainDigits = (text) =>
  text.replace(/[\u0966-\u096f\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) % 16 - 6))

/* One spelling per phone number, digits only with the country code
   (918436299320), so the same person always lands on the same record.

   An Indian number is ten digits after the 91 or the 0: a mobile, or a
   landline with its area code. Area codes that start with 1 (Delhi) need the 0
   or +91 in front, because ten bare digits like that are usually a slip.
   Returns null for anything that cannot be a phone number. */
export function normalisePhone(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null
  const text = plainDigits(String(raw).trim())
  const digits = text.replace(/\D/g, '').replace(/^00/, '')
  const abroad = text.startsWith('+') || /^\D*00/.test(text)

  if (!abroad && digits.length === 10) return /^[2-9]/.test(digits) ? `91${digits}` : null
  if (!abroad && digits.length === 11 && digits.startsWith('0')) return /^0[1-9]/.test(digits) ? `91${digits.slice(1)}` : null
  /* +91 098765 43210: the 0 is one too many. */
  if (/^910[1-9]\d{9}$/.test(digits)) return `91${digits.slice(3)}`
  if (digits.startsWith('91')) return /^91[1-9]\d{9}$/.test(digits) ? digits : null
  return abroad && /^[1-9]\d{7,14}$/.test(digits) ? digits : null
}
