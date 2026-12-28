import { useEffect, useRef, useState } from 'react'
import Seo from '../components/Seo'
import { Go, WhatsApp } from '../site/nav'
import { tenDigits } from '../site/Send'
import { Full, SaveNote, Trap } from '../site/FormParts'
import useSave from '../site/useSave'
import { saveCandidate } from '../api/candidate'
import { useWords } from '../i18n'

const Q = [
  { id: 'name', ask: 'What is your name?', auto: 'name', label: 'Name', max: 80 },
  { id: 'phone', ask: 'Your WhatsApp number?', type: 'tel', auto: 'tel', label: 'WhatsApp', check: (v) => (tenDigits(v) ? '' : 'Please write your 10-digit mobile number') },
  { id: 'role', ask: 'What work do you want?', label: 'Work', pick: ['Cook or chef', 'Waiter or service', 'Cleaning or housekeeping', 'Manager', 'Sales', 'Computer or software', 'Other work'] },
  { id: 'years', ask: 'How long have you done this work?', label: 'Experience', pick: ['I am new', 'Less than 1 year', '1 to 3 years', '3 to 5 years', 'More than 5 years'] },
  { id: 'last', ask: 'Where did you work last?', label: 'Last job', max: 200, hint: 'Write “first job” if you have not worked before.' },
  { id: 'area', ask: 'Where do you live, and how far can you go for work?', label: 'Area', max: 200, hint: 'For example: Panagarh, up to 20 km.' },
  { id: 'speak', ask: 'Which languages do you speak?', label: 'Languages', many: ['Bangla', 'Hindi', 'English', 'Other'] },
  { id: 'pay', ask: 'How much do you want in a month?', label: 'Salary wanted', max: 60, hint: 'In hand, in rupees.' },
  { id: 'start', ask: 'When can you start?', label: 'Can start', pick: ['Tomorrow', 'Within a week', 'Within a month', 'Later'] },
  { id: 'more', ask: 'Anything else we should know?', label: 'About me', max: 1000, long: true, optional: true, hint: 'After you send this, you can also send us a voice note, a photo or your CV on WhatsApp.' },
]

/* The answers stay in this tab until they are sent, so a reload or a look at
   another page does not start the form again. Closing the tab clears them. */
const KEY = 'ez.join'
const recall = () => { try { return JSON.parse(window.sessionStorage.getItem(KEY)) ?? {} } catch { return {} } }
const remember = (v) => { try { if (v) window.sessionStorage.setItem(KEY, JSON.stringify(v)); else window.sessionStorage.removeItem(KEY) } catch { /* private window */ } }

const isEmpty = (v) => !v || !v.length || (typeof v === 'string' && !v.trim())
/* Never further than the first question that still needs an answer. */
const reach = (n, a) => { const gap = Q.findIndex((q) => !q.optional && isEmpty(a[q.id])); return Math.min(n, gap < 0 ? Q.length : gap) }

/* One question on screen at a time. The answers are saved for the team when the
   person agrees and presses send, and also become a WhatsApp message.
   Each question is a step in the browser's history, so the phone's own Back
   button goes to the question before. */
export default function Join() {
  const tr = useWords()
  const [at, setAt] = useState(0)
  const [a, setA] = useState({})
  const [ok, setOk] = useState(false)
  const [bad, setBad] = useState('')
  const head = useRef(null)
  const moved = useRef(false)
  const trap = useRef(null)
  const { state, press, again } = useSave(saveCandidate)

  const answers = useRef(a)
  answers.current = a
  const [ready, setReady] = useState(false)
  /* The page arrives already drawn at question one, so the rest is put back
     after that. */
  useEffect(() => {
    const kept = recall()
    const had = kept.a ?? {}
    setA(had)
    const from = reach(window.history.state?.join ?? kept.at ?? 0, had)
    setAt(from)
    if (from) window.history.replaceState({ ...window.history.state, join: from }, '')
    setReady(true)
    const back = (e) => { moved.current = true; setBad(''); setAt(reach(e.state?.join ?? 0, answers.current)) }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  useEffect(() => { if (ready) remember(state === 'saved' ? null : { a, at }) }, [ready, state, a, at])

  useEffect(() => { if (moved.current) head.current?.focus({ preventScroll: true }) }, [at])
  const q = Q[at]
  const show = (n) => { moved.current = true; setBad(''); setAt(n) }
  const go = (n) => { window.history.pushState({ ...window.history.state, join: n, joined: true }, ''); show(n) }
  /* `joined` says the question before is the page before in the history. */
  const back = () => {
    if (window.history.state?.joined) { window.history.back(); return }
    window.history.replaceState({ ...window.history.state, join: at - 1 }, '')
    show(at - 1)
  }
  const next = (v = a[q.id]) => {
    const why = isEmpty(v) ? (q.optional ? '' : 'Please answer this one') : q.check?.(v) || ''
    if (why) setBad(why)
    else go(at + 1)
  }
  const set = (v) => { setBad(''); setA((x) => ({ ...x, [q.id]: v })) }
  const text = [tr('Hello eZentix, I am looking for work.'), ...Q.filter((x) => a[x.id]?.length).map((x) => `${tr(x.label)}: ${[].concat(a[x.id]).map((v) => (x.pick || x.many ? tr(v) : v)).join(', ').trim()}`), tr('You may keep these details to find me work.')].join('\n')

  const save = (e) => {
    const form = { name: a.name.trim(), phone: tenDigits(a.phone), role: a.role, years: a.years, lastJob: a.last, area: a.area, languages: a.speak, pay: a.pay, start: a.start, about: a.more || '', consent: true, website: trap.current.value }
    if (!press(form)) e.preventDefault()
  }

  return (
    <>
      <Seo />
      <main id="main">
        <section className="band band--first">
          <div className="wrap join">
            <div className="split__text">
              <h1>{tr('Looking for work? Tell us about you.')}</h1>
              <p>{tr('Ten short questions. Restaurants, shops and clinics ask us for good people, and we will call you when there is work that fits.')}</p>
            </div>
            <form className="ask-one" onSubmit={(e) => { e.preventDefault(); if (q) next() }}>
              <div className="ask-one__bar" role="progressbar" aria-label={tr('Questions answered')} aria-valuemin="0" aria-valuemax={Q.length} aria-valuenow={at}><i style={{ transform: `scaleX(${at / Q.length})` }} /></div>
              {q ? (
                <div className="ask-one__q" key={q.id}>
                  <p className="num">{tr('{n} of {all}', { n: at + 1, all: Q.length })}</p>
                  <h2 id="q" ref={head} tabIndex={-1}>{tr(q.ask)}</h2>
                  {q.pick || q.many ? (
                    <div className="can" role="group" aria-labelledby="q">
                      {(q.pick || q.many).map((o) => {
                        const many = a[q.id] || []
                        return (
                          <label key={o} className="chip">
                            <input type={q.many ? 'checkbox' : 'radio'} name={q.id} checked={q.many ? many.includes(o) : a[q.id] === o} onChange={() => set(q.many ? (many.includes(o) ? many.filter((x) => x !== o) : [...many, o]) : o)} />
                            <span>{tr(o)}</span>
                          </label>
                        )
                      })}
                    </div>
                  ) : q.long
                    ? <textarea rows="4" maxLength={q.max} aria-labelledby="q" aria-describedby="q-hint" value={a[q.id] || ''} onChange={(e) => set(e.target.value)} />
                    : <input maxLength={q.max} type={q.type} inputMode={q.type} autoComplete={q.auto} aria-labelledby="q" aria-describedby="q-hint" aria-invalid={!!bad} value={a[q.id] || ''} onChange={(e) => set(e.target.value)} />}
                  {q.max && <Full value={a[q.id]} max={q.max} />}
                  <p id="q-hint" className="ask-one__hint" role={bad ? 'alert' : undefined}>{tr(bad || q.hint)}</p>
                </div>
              ) : (
                <div className="ask-one__q" key="end">
                  <Trap box={trap} />
                  <h2 ref={head} tabIndex={-1}>{tr('Thank you, {name}. One last thing.', { name: a.name?.trim().split(' ')[0] })}</h2>
                  <label className="agree"><input type="checkbox" checked={ok} onChange={() => setOk(!ok)} /><span>{tr('eZentix may keep these details and share them with a business that has work for me. I can ask to delete them any time.')} <Go to="/privacy" className="link">{tr('Read how')}</Go></span></label>
                  {ok ? <WhatsApp text={text} className="btn btn--big" onClick={save}>{tr('Send on WhatsApp')}</WhatsApp> : <button type="button" className="btn btn--big" disabled>{tr('Tick the box to send')}</button>}
                  <SaveNote state={state} again={again} saved={tr('We have your details. We will call you when there is work that fits.')} />
                </div>
              )}
              <div className="acts ask-one__go">
                {at > 0 && <button type="button" className="btn btn--quiet" onClick={back}>{tr('Back')}</button>}
                {q && <button type="submit" className="btn">{q.optional && !a[q.id] ? tr('Skip') : tr('Next')}</button>}
              </div>
            </form>
          </div>
        </section>
      </main>
    </>
  )
}
