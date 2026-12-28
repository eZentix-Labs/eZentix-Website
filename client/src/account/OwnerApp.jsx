import { useEffect, useRef, useState } from 'react'
import { owner } from '../api/client'
import { CONTACT } from '../data/content'
import { waLink } from '../site/nav'
import { addDays, dayOf, phoneWords, titleOf, withDays } from '../team/words'
import { Field, Problem, Tick, useLoad } from '../team/parts'
import Dashboard, { Bills, monthsTogether, togetherWords } from './Dashboard'
import { problemOf, useTask } from './problems'
import { LANGS, wordsFor } from './strings'
import '../styles/app.css'

/* The language is shared with the public pages: they write the same key, and
   the header listens for 'ez-lang'. */
const LANG_KEY = 'ez.lang'
const known = (l) => LANGS.some(([id]) => id === l)
const keepLang = (l) => { try { window.localStorage.setItem(LANG_KEY, l) } catch { /* private window */ } }
function firstLang() {
  let saved = null
  try { saved = window.localStorage.getItem(LANG_KEY) } catch { /* private window */ }
  const page = document.documentElement.lang.slice(0, 2)
  return known(saved) ? saved : known(page) ? page : 'en'
}
const toTop = (top = 0) => window.scrollTo({ top, behavior: 'instant' })

/*
 * The owner's side: sign in with a phone number and a code, then their page.
 *
 * When a sign-in runs out while the page is open, the page is only hidden
 * behind the sign-in, so what they were writing is still there afterwards.
 */
export default function OwnerApp() {
  /* 0 is nobody; a new number is a new page. */
  const [page, setPage] = useState(() => (owner.signedIn() ? 1 : 0))
  const [ended, setEnded] = useState(false)
  const [turn, setTurn] = useState(0)
  const [lang, setLang] = useState(firstLang)
  const phone = useRef('')
  const place = useRef(0)
  const t = wordsFor(lang)

  /* The language they came with is kept too, or a reload would forget it. */
  useEffect(() => { if (lang !== 'en') keepLang(lang) }, [lang])
  const hidden = useRef(false)
  hidden.current = ended
  useEffect(() => owner.onEnded(() => {
    if (!hidden.current) place.current = window.scrollY
    hidden.current = true
    setEnded(true)
  }), [])
  /* After the change is on the screen, or a short page would show its foot. */
  const shown = `${page} ${ended}`, was = useRef(shown)
  useEffect(() => {
    if (was.current === shown) return
    was.current = shown
    toTop(ended ? 0 : place.current)
  }, [shown, ended])

  const speak = (l) => { setLang(l); keepLang(l); window.dispatchEvent(new Event('ez-lang')) }
  const leave = () => { owner.signOut(); place.current = 0; phone.current = ''; setEnded(false); setPage(0) }
  const enter = (user) => {
    if (ended && phone.current && user?.phone === phone.current) setTurn((n) => n + 1)
    else { place.current = 0; setPage((n) => n + 1) }
    setEnded(false)
  }
  return (
    <main id="main" className="app app--owner" lang={lang}>
      <div className="langs" role="group" aria-label={t.language}>
        {LANGS.map(([l, name]) => <button key={l} lang={l} aria-pressed={lang === l} onClick={() => speak(l)}>{name}</button>)}
      </div>
      {(!page || ended) && <SignIn t={t} ended={ended} known={phone.current} onDone={enter} />}
      {page > 0 && <div hidden={ended}><OwnerPage key={page} t={t} turn={turn} onLeave={leave} onOpen={(p) => { phone.current = p }} /></div>}
    </main>
  )
}

/* The code arrives in WhatsApp, and the phone may drop this page meanwhile. So
   it is written down that one was asked for, and the box is there on return. */
const ASKED_KEY = 'ez.owner.asked'
const KEEP_MS = 15 * 60 * 1000
const WAIT_S = 60
const asked = {
  read: () => {
    try {
      const a = JSON.parse(window.sessionStorage.getItem(ASKED_KEY))
      return a?.phone && Date.now() - a.at < KEEP_MS ? a : null
    } catch { return null }
  },
  write: (a) => { try { window.sessionStorage.setItem(ASKED_KEY, JSON.stringify(a)) } catch { /* private window */ } },
  clear: () => { try { window.sessionStorage.removeItem(ASKED_KEY) } catch { /* private window */ } },
}

/* Seconds until another code may be asked for. */
function useWait(at) {
  const [now, setNow] = useState(() => Date.now())
  const left = at ? Math.min(WAIT_S, Math.ceil(WAIT_S - (now - at) / 1000)) : 0
  const on = left > 0
  useEffect(() => {
    setNow(Date.now())
    if (!on) return undefined
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [at, on])
  return Math.max(0, left)
}

function SignIn({ t, ended, known: before, onDone }) {
  const [sent, setSent] = useState(asked.read)
  const [phone, setPhone] = useState(sent?.phone ?? (before ? phoneWords(before) : ''))
  const [code, setCode] = useState('')
  const { busy, error, run, setError } = useTask()
  const wait = useWait(sent?.at)

  const open = (got) => {
    const now = { phone, at: Date.now() }
    setSent({ ...now, ...got })
    /* The preview shows the code itself and forgets it on reload. */
    if (!got?.testCode) asked.write(now)
  }
  const ask = () => run(async () => {
    try {
      open(await owner.askCode(phone))
      setCode('')
    } catch (err) {
      /* Too soon or too often: a code they got earlier may still be good. */
      if (err.status === 429) open()
      throw err
    }
  }, 'ask')
  const enter = () => run(async () => { const user = await owner.signIn(phone, code); asked.clear(); onDone(user) }, 'enter')
  const back = () => { asked.clear(); setSent(null); setCode(''); setError('') }
  const write = <p className="small">{t.newHere} <a className="link" href={waLink(t.hello)} target="_blank" rel="noopener noreferrer">{t.sendWhatsApp}</a></p>

  return (
    <section className="door">
      <h1>{sent ? t.codeTitle : ended ? t.signAgain : t.signTitle}</h1>
      {sent ? (
        <form onSubmit={(e) => { e.preventDefault(); enter() }}>
          <p>{t.codeHelp(phone)}</p>
          {sent.testCode && <p className="aside">Preview only. Your code is <b className="num">{sent.testCode}</b></p>}
          <Field key="code" id="o-code" label={t.code} type="text" inputMode="numeric" autoComplete="one-time-code" maxLength="7" autoFocus required value={code} onChange={(e) => setCode(e.target.value)} />
          <Problem>{t.problems[error]}</Problem>
          <button className="btn btn--big" disabled={busy}>{busy ? t.wait : t.open}</button>
          <div className="door__more">
            <button type="button" className="plain num" disabled={busy || wait > 0} onClick={ask}>{wait > 0 ? t.againIn(wait) : t.again}</button>
            <button type="button" className="plain" onClick={back}>{t.otherNumber}</button>
          </div>
          {write}
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); ask() }}>
          <p>{t.signHelp}</p>
          <Field key="phone" id="o-phone" label={t.phone} type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Problem>{t.problems[error]}</Problem>
          <button className="btn btn--big" disabled={busy}>{busy ? t.wait : t.sendCode}</button>
          {write}
        </form>
      )}
    </section>
  )
}

/* What happens next, in one sentence that is still true today. */
function nextStep(a, t) {
  const today = dayOf()
  if (a.customerSince) {
    const since = dayOf(a.customerSince)
    return t.withUs(t.dayIn(since), togetherWords(monthsTogether(since), t))
  }
  const { demo } = a
  if (demo && demo.day >= today) return (demo.confirmed ? t.demoFixed : t.demoAsked)(t.when(demo.day, demo.time))

  const lately = (at, days) => at && dayOf(at) >= addDays(today, -days)
  const wrote = a.history.find((h) => h.kind === 'enquiry')?.at
  const off = a.history.find((h) => h.code === 'demo_cancelled')?.at
  const quote = a.bills.find((b) => b.kind === 'quote' && b.state === 'sent')
  if (quote && (!wrote || quote.day >= dayOf(wrote))) return t.quoteHere
  /* A message we have yet to answer: newer than the demo, and not old. */
  if (lately(wrote, 7) && !(off > wrote) && !(demo && dayOf(wrote) <= demo.day)) return t.gotIt
  if (off && !demo && !(wrote > off) && lately(off, 30)) return t.demoOff
  if (demo && demo.day >= addDays(today, -30)) return (demo.confirmed ? t.demoOver : t.demoMissed)(t.dayIn(demo.day))
  return quote ? t.quoteHere : t.anyTime
}

function History({ a, t }) {
  return (
    <ol className="line">
      {a.history.map((h) => (
        <li key={h.id}>
          <p className="line__at num">{t.time(h.at)}</p>
          <p>{h.kind === 'enquiry' ? t.kinds[h.form?.kind] ?? t.kinds.question : t.change(h) ?? withDays(h.text, t.day)}</p>
          {h.form?.message && <p className="line__said">{h.form.message}</p>}
          {h.form?.demoDay && <p className="line__said">{t.forDay(t.whenIn(h.form.demoDay, h.form.demoTime))}</p>}
        </li>
      ))}
    </ol>
  )
}

function OwnerPage({ t, turn, onLeave, onOpen }) {
  const { data: a, error, again } = useLoad(owner.account, [turn])
  const { busy, error: saveError, run } = useTask()
  useEffect(() => { if (a) onOpen(a.phone) }, [a]) // eslint-disable-line react-hooks/exhaustive-deps -- only when the account comes in
  if (error && !a) {
    return (
      <section className="door">
        <h1>{t.notOpen}</h1>
        <p>{t.problems[problemOf(error)]}</p>
        <button className="btn" onClick={again}>{t.tryAgain}</button>
        <button className="plain" onClick={onLeave}>{t.signOut}</button>
      </section>
    )
  }
  if (!a) return <p className="wait">{t.opening}</p>

  const offers = (e) => { const on = e.target.checked; run(async () => { await owner.update({ offersOk: on }); again() }) }
  return (
    <div className="own">
      <header className="own__head">
        <h1>{titleOf(a)}</h1>
        <p className="own__next">{nextStep(a, t)}</p>
        <div className="acts">
          <a className="btn" href={waLink(t.helloFrom(titleOf(a)))} target="_blank" rel="noopener noreferrer">{t.write}</a>
          <a className="btn btn--quiet" href={`tel:${CONTACT.phone}`}>{t.call}</a>
        </div>
      </header>
      {a.customerSince ? (
        <>
          <Dashboard a={a} t={t} again={again} />
          <details className="side"><summary>{t.everything}</summary><History a={a} t={t} /></details>
        </>
      ) : (
        <>
          {a.services.length > 0 && <section><h2>{t.asked}</h2><ul className="tags">{a.services.map((s) => <li key={s}>{s}</li>)}</ul></section>}
          <Bills list={a.bills} t={t} again={again} />
          {a.history.length > 0 && <section><h2>{t.soFar}</h2><History a={a} t={t} /></section>}
        </>
      )}
      <section className="own__foot">
        <Tick id="o-offers" checked={a.offersOk} disabled={busy} onChange={offers}>{t.offers}</Tick>
        <Problem>{t.problems[saveError]}</Problem>
        <p>{t.signedInAs} <span className="num">{phoneWords(a.phone)}</span></p>
        <button className="plain" onClick={onLeave}>{t.signOut}</button>
      </section>
    </div>
  )
}
