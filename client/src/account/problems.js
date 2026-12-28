import { useCallback } from 'react'
import { useAction } from '../team/parts'

/*
 * What went wrong, as the name of a line in strings.js, so the owner reads it
 * in their own language and it changes when they change the language.
 * `place` is 'ask' (asking for a code) or 'enter' (typing it in).
 */
export function problemOf(err, place) {
  const { status, message } = err
  if (status === 0) return 'noNet'
  if (place === 'ask') {
    if (status === 400) return 'badPhone'
    if (status === 503 && /not open/.test(message)) return 'closed'
    /* The first two are said by server/src/services/loginCodes.js. */
    if (status === 429) return /just made/.test(message) ? 'justSent' : /today/.test(message) ? 'codesToday' : 'codesHour'
  }
  if (status === 401) return place === 'enter' ? 'badCode' : 'signedBack'
  if (status === 429) return place === 'enter' ? 'tries' : 'tooMany'
  if (status === 409) return 'changed'
  if (status === 404) return 'nothing'
  return 'oops'
}

/* useAction, with the problem as such a name instead of an English sentence. */
export function useTask() {
  const { run: start, ...rest } = useAction()
  const run = useCallback((fn, place) => start(async () => {
    try {
      return await fn()
    } catch (err) {
      throw new Error(problemOf(err, place))
    }
  }), [start])
  return { ...rest, run }
}
