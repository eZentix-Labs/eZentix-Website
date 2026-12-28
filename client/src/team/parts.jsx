import { useCallback, useEffect, useRef, useState } from 'react'
import { withDays } from './words'

/* Runs an action once at a time and keeps its error in words. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = useCallback(async (fn) => {
    setBusy(true)
    setError('')
    try {
      return await fn()
    } catch (err) {
      setError(err.message)
      return undefined
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, run, setError }
}

/* Loads something, and again on demand. A slow old answer never replaces a
   newer one. What again() returns is done once the newest answer is here, or
   could not be had, so a button can stay busy until its change shows. */
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, error: null })
  const [turn, setTurn] = useState(0)
  const waiting = useRef([])
  useEffect(() => {
    let live = true
    const done = () => { if (live) waiting.current.splice(0).forEach((go) => go()) }
    load().then((data) => live && setState({ data, error: null }), (error) => live && setState((s) => ({ ...s, error }))).then(done)
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, turn])
  /* Someone who leaves the page is not kept waiting. */
  useEffect(() => () => waiting.current.splice(0).forEach((go) => go()), [])
  return { ...state, again: useCallback(() => new Promise((go) => { waiting.current.push(go); setTurn((n) => n + 1) }), []) }
}

export const Field = ({ label, hint, ...input }) => (
  <label className="fld">{label}<input {...input} />{hint && <span className="fld__hint">{hint}</span>}</label>
)
export const Choose = ({ label, options, ...rest }) => (
  <label className="fld">{label}<select {...rest}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
)
export const Tick = ({ children, ...rest }) => <label className="tickbox"><input type="checkbox" {...rest} /><span>{children}</span></label>
export const Problem = ({ children }) => (children ? <p className="problem" role="alert">{typeof children === 'string' ? withDays(children) : children}</p> : null)

/* Looks again every so often while someone is watching, and at once when they
   come back to the page, the internet returns or they have signed in again
   ('ez:back', see session.js). */
export function useRefresh(again, seconds) {
  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && again()
    const t = setInterval(look, seconds * 1000)
    document.addEventListener('visibilitychange', look)
    window.addEventListener('online', look)
    window.addEventListener('ez:back', look)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', look)
      window.removeEventListener('online', look)
      window.removeEventListener('ez:back', look)
    }
  }, [again, seconds])
}

/* Over a page that has something to show but could not get the newest. */
export const Old = ({ error, again }) => (error
  ? <div className="old" role="status"><p><b>This page may be out of date.</b> {error.message}</p><button className="btn btn--quiet btn--small" onClick={again}>Try again</button></div>
  : null)
export const Stuck = ({ error, again }) => <div className="stuck"><p>{error.message}</p><button className="btn btn--quiet btn--small" onClick={again}>Try again</button></div>

/* A button that asks once more before it acts. */
export function Sure({ label, ask, yes, no = 'Keep it', busy, onYes, onAsk, className = 'plain', children, ...rest }) {
  const [asked, setAsked] = useState(false)
  if (!asked) return <button type="button" className={className} disabled={busy} onClick={() => { setAsked(true); onAsk?.() }} {...rest}>{label}</button>
  return (
    <div className="sure" role="group" aria-label={label}>
      <p>{ask}</p>
      {children}
      <div className="acts">
        <button type="button" className="btn btn--small" disabled={busy} onClick={async () => { if ((await onYes()) !== undefined) setAsked(false) }}>{yes}</button>
        <button type="button" className="btn btn--quiet btn--small" autoFocus disabled={busy} onClick={() => setAsked(false)}>{no}</button>
      </div>
    </div>
  )
}

/* Puts the keyboard in the first field of a form that has just opened. */
export function useFirstField() {
  const ref = useRef(null)
  useEffect(() => { ref.current?.querySelector('input, select, textarea')?.focus() }, [])
  return ref
}
/* And back on the button that opened it, once it has closed. */
export function useFocusBack(open, idOf) {
  const was = useRef(open)
  useEffect(() => {
    if (was.current !== null && open === null) document.getElementById(idOf(was.current))?.focus()
    was.current = open
  }, [open, idOf])
}
