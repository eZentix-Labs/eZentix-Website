import { candidates } from './client'

/*
 * Saves someone looking for work, from the job form:
 *
 *   saveCandidate({ name, phone, role, years, lastJob, area, languages: [],
 *     pay, start, about, consent: true, ref })
 *
 * Name, phone and consent are required. The same `ref` sent twice is saved
 * once. Never throws: { ok: true } or
 * { ok: false, status, message }; status is 0 when the server did not answer.
 */
export async function saveCandidate(form) {
  try {
    await candidates.send(form)
    return { ok: true }
  } catch (err) {
    return { ok: false, status: err.status, message: err.message }
  }
}
