import { useCallback, useEffect, useState } from 'react'

/*
 * What someone has typed and not saved. It stays when they open another tab,
 * row or customer, until it is saved or they sign out. Kept in memory only:
 * customers' details should not stay behind on a phone.
 */
const kept = new Map()
export const hasDraft = (key) => kept.has(key)
export const dropDraft = (key) => kept.delete(key)
export const forgetDrafts = () => kept.clear()

export function useDraft(key, empty) {
  const [, look] = useState(0)
  const value = kept.has(key) ? kept.get(key) : empty
  const set = useCallback((v) => {
    const next = typeof v === 'function' ? v(kept.has(key) ? kept.get(key) : empty) : v
    if (JSON.stringify(next) === JSON.stringify(empty)) kept.delete(key)
    else kept.set(key, next)
    look((n) => n + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return [value, set]
}

/* Takes out what was just sent, and keeps what was typed while it went. */
export const without = (sent) => (now) => (now.startsWith(sent) ? now.slice(sent.length).trimStart() : now)

/*
 * A form over something others may change too. Only the fields touched here
 * are kept, each with what it said before, so the rest follow the newest and
 * only the touched ones are sent.
 */
const NONE = {}
const words = (v) => String(v ?? '')
export function useEdits(key, base) {
  const [edits, setEdits] = useDraft(key, NONE)
  const set = (changes) => setEdits((old) => {
    const next = { ...old }
    for (const [k, v] of Object.entries(changes)) {
      const was = old[k] ? old[k].was : words(base[k])
      if (words(v) === words(base[k])) delete next[k]
      else next[k] = { now: v, was }
    }
    return next
  })
  const each = (f) => Object.fromEntries(Object.entries(edits).map(([k, e]) => [k, f(e)]))
  return {
    value: (k) => (edits[k] ? edits[k].now : base[k] ?? ''),
    set,
    dirty: Object.keys(edits).length > 0,
    changes: () => each((e) => e.now),
    before: () => Object.fromEntries(Object.entries(edits).filter(([, e]) => !e.seen).map(([k, e]) => [k, e.was])),
    /* Saved: what was typed since stays, now over what was just saved. */
    saved: () => setEdits((now) => Object.fromEntries(Object.entries(now).filter(([k, e]) => e.now !== edits[k]?.now).map(([k, e]) => [k, edits[k] ? { now: e.now, was: words(edits[k].now) } : e]))),
    /* They were told a colleague changed it. The next save is on purpose. */
    seen: () => setEdits((now) => Object.fromEntries(Object.entries(now).map(([k, e]) => [k, { ...e, seen: true }]))),
    drop: () => setEdits(NONE),
  }
}

/* The browser asks before the page closes over something unsaved. */
export function useAskBeforeClosing() {
  useEffect(() => {
    const ask = (e) => { if (kept.size) e.preventDefault() }
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [])
}
