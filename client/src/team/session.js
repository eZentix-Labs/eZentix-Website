import { team as api } from '../api/client'

/*
 * The team's calls, with one thing added: when a sign-in has ended, whatever
 * was being done, TeamApp hears of it and asks for the password on top of the
 * page, so nothing that was typed is lost.
 */
const GONE = 'You were signed out. Sign in, then try this again'
let tell = () => {}
export const onGone = (fn) => { tell = fn; return () => { tell = () => {} } }

const OUTSIDE = ['signedIn', 'signOut', 'signIn']
export const team = Object.fromEntries(Object.entries(api).map(([name, call]) => [name, OUTSIDE.includes(name) ? call : async (...a) => {
  try {
    return await call(...a)
  } catch (err) {
    if (err.status === 401) { err.message = GONE; tell() }
    throw err
  }
}]))

/* Pages that are open look again once someone is back. */
export const BACK = 'ez:back'
export const sayBack = () => window.dispatchEvent(new Event(BACK))
