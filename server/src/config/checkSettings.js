import { onlyLocal, readOrigins } from './origins.js'

/*
 * Settings that would leave the live site open, or its forms broken, stop the
 * server here with a sentence that says what to change. On Render a version
 * that does not start never replaces the one that is running.
 */

/* Secrets that anyone who has seen the code knows. */
const KNOWN = ['change-this', 'dev-only', 'test-secret']

export function settingProblems(env = process.env) {
  /* Render sets RENDER on everything it runs. */
  const live = env.NODE_ENV === 'production'
  if (!live) return env.RENDER ? ['NODE_ENV must be production on Render. Anything else can show sign-in codes to strangers'] : []

  const problems = []
  const secret = env.JWT_SECRET?.trim() || ''
  if (secret.length < 32) problems.push('JWT_SECRET must be a random string of at least 32 characters')
  else if (KNOWN.some((k) => secret.toLowerCase().includes(k)) || new Set(secret).size < 10) {
    problems.push('JWT_SECRET is the example from the code, or too easy to guess. Make a new random one (server/.env.example says how)')
  }

  const { origins, wrong } = readOrigins(env.CLIENT_ORIGIN)
  if (wrong.length) problems.push(`CLIENT_ORIGIN has something that is not a web address: ${wrong.join(', ')}`)
  else if (!origins.size || onlyLocal(origins)) problems.push('CLIENT_ORIGIN must be the address of the site, such as https://www.ezentix.com. Without it no form can be saved')

  if (env.USE_MEMORY_DB === 'true') problems.push('USE_MEMORY_DB is for trying things out: everything saved in it is lost')
  return problems
}
