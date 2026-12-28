import { useState } from 'react'
import { owner } from '../api/client'
import { addMonths, amountWords, dayOf } from '../team/words'
import { Problem } from '../team/parts'
import { useTask } from './problems'
import Trend from './Trend'

/* The page of an owner who has become a customer. */

/* The same day some months on; 31 August plus 6 is the last of February. */
const monthsOn = (day, n) => {
  const month = addMonths(day.slice(0, 7), n)
  const last = new Date(Date.UTC(...month.split('-').map(Number), 0)).getUTCDate()
  return `${month}-${String(Math.min(Number(day.slice(8)), last)).padStart(2, '0')}`
}
export function monthsTogether(since, today = dayOf()) {
  let n = 0
  while (monthsOn(since, n + 1) <= today) n += 1
  return n
}
export function togetherWords(months, t) {
  const years = Math.floor(months / 12), rest = months % 12
  return [years > 0 && t.years(years), rest > 0 && t.months(rest)].filter(Boolean).join(t.and ? ` ${t.and} ` : ' ')
}

export default function Dashboard({ a, t, again }) {
  const since = dayOf(a.customerSince)
  const months = monthsTogether(since)
  const [period, setPeriod] = useState(0)
  const [asking, setAsking] = useState('')
  /* "6 months" stops at the sixth full month with us. */
  const until = period ? addMonths(since.slice(0, 7), period - 1) : '9999-12'
  const lastDay = period ? monthsOn(since, period) : '9999-12-31'
  const tabs = [[6, t.p6], [12, t.p12]].filter(([n]) => months >= n)
  const joined = since.slice(0, 7), thisMonth = dayOf().slice(0, 7)
  const measures = a.measures.filter((m) => m.start.month <= until).map((m) => ({
    ...m,
    readings: m.readings.filter((r) => r.month <= until),
    counted: m.readings.length > 0,
    /* The month after the start has not ended yet. */
    running: addMonths(m.start.month, 1) >= thisMonth,
    /* We began to follow this one after we began together. */
    later: m.start.month > joined,
    before: m.start.month < joined,
  }))
  const none = a.measures.some((m) => m.readings.length) ? t.noneThen
    : months < 1 ? t.noNumbers
      : measures.some((m) => m.running) ? t.noReading : t.noNumbersLate
  const work = a.work.filter((w) => !period || (w.state === 'done' && w.day <= lastDay))
  /* Added below what they were writing, never over it. */
  const tell = (text) => {
    setAsking((was) => (was.includes(text.trim()) ? was : was.trim() ? `${was.trimEnd()}\n${text}` : text))
    window.requestAnimationFrame(() => {
      const box = document.getElementById('o-need')
      box?.focus()
      box?.setSelectionRange(box.value.length, box.value.length)
    })
  }

  return (
    <>
      {tabs.length > 0 && (
        <div className="when" role="group" aria-label={t.period}>
          {[...tabs, [0, t.pAll]].map(([n, name]) => <button key={n} aria-pressed={period === n} onClick={() => setPeriod(n)}>{name}</button>)}
        </div>
      )}
      <Hero measures={measures} none={none} t={t} />
      {measures.length > 0 && <Numbers measures={measures} t={t} again={again} tell={tell} />}
      <Bought list={a.bought} t={t} />
      <WorkDone key={period} list={work} t={t} />
      <Journey a={a} since={since} months={months} t={t} />
      <Bills list={a.bills} t={t} again={again} />
      <Ask t={t} text={asking} setText={setAsking} again={again} />
    </>
  )
}

/* 12% to 7% is not "5% less", so a share says up or down instead. */
function gapWords(m, now, t) {
  const gap = now.value - m.start.value
  const then = amountWords(m.start.value, m.unit), month = t.monthName(m.start.month)
  if (gap === 0) return t.same(then, month, m.later)
  if (m.unit === 'percent') return (gap > 0 ? t.up : t.down)(then, month, m.later)
  return (gap > 0 ? t.more : t.less)(amountWords(Math.abs(gap), m.unit), then, month, m.later)
}

function Hero({ measures, none, t }) {
  const m = measures.find((x) => x.readings.length)
  if (!m) return <p className="none">{none}</p>
  const now = m.readings.at(-1)
  return (
    <section className="hero-num">
      <p className="hero-num__what">{t.measures[m.key]}, {t.inMonth(t.monthName(now.month))}</p>
      <p className="hero-num__big">{amountWords(now.value, m.unit)}</p>
      <p>{gapWords(m, now, t)}</p>
    </section>
  )
}

function Numbers({ measures, t, again, tell }) {
  return (
    <section>
      <h2>{t.numbers}</h2>
      <ul className="nums">{measures.map((m) => <Measure key={m.id} m={m} t={t} again={again} tell={tell} />)}</ul>
    </section>
  )
}

function Measure({ m, t, again, tell }) {
  const { busy, error, run } = useTask()
  const [said, setSaid] = useState(false)
  const now = m.readings.at(-1)
  const start = amountWords(m.start.value, m.unit)
  /* If we corrected the number meanwhile, the new one is fetched and shown. */
  const yes = () => run(async () => {
    try {
      await owner.agree(m.id, m.start.value, m.start.month)
      setSaid(true)
    } finally {
      again()
    }
  })
  return (
    <li className="numc">
      <h3>{t.measures[m.key]}</h3>
      <dl className="numc__two">
        <div><dt>{m.later ? t.thenLater : t.then}</dt><dd>{start}</dd></div>
        <div><dt>{now ? t.monthName(now.month) : t.now}</dt><dd>{now ? amountWords(now.value, m.unit) : '–'}</dd></div>
      </dl>
      {now ? <Trend measure={m} readings={m.readings} t={t} /> : <p className="none">{m.counted ? t.noneThen : m.running ? t.noReading : t.noReadingLate}</p>}
      <p className="small">{t.sources[m.source]}</p>
      {!m.agreed && !said && (
        <div className="numc__ask">
          <p><b>{(m.before ? t.agreeAsk : t.agreeAskLater)(start, t.monthName(m.start.month))}</b></p>
          <p>{t.agreeWhy}</p>
          <div className="acts">
            <button className="btn btn--small" disabled={busy} onClick={yes}>{t.yes}</button>
            <button className="btn btn--quiet btn--small" onClick={() => tell(t.noText(t.measures[m.key], start))}>{t.noTell}</button>
          </div>
          <Problem>{t.problems[error]}</Problem>
        </div>
      )}
      {m.readings.length > 0 && (
        <details>
          <summary>{t.everyMonth}</summary>
          <table className="months num">
            <thead className="sr-only"><tr><th>{t.month}</th><th>{t.measures[m.key]}</th></tr></thead>
            <tbody>
              {[...m.readings].reverse().map((r) => <tr key={r.month}><th scope="row">{t.monthName(r.month)}</th><td>{amountWords(r.value, m.unit)}</td></tr>)}
              <tr><th scope="row">{t.start}, {t.monthName(m.start.month)}</th><td>{start}</td></tr>
            </tbody>
          </table>
        </details>
      )}
    </li>
  )
}

const RANK = { running: 0, waiting: 1, paused: 2, done: 3 }
function Bought({ list, t }) {
  if (!list.length) return null
  return (
    <section>
      <h2>{t.services}</h2>
      <ul className="have">
        {[...list].sort((x, y) => RANK[x.state] - RANK[y.state]).map((s) => (
          <li key={s.id} data-state={s.state}>
            <p className="have__name">{s.name}</p>
            <p className="have__state">{t.states[s.state]}{s.startedOn && s.state === 'running' && `, ${t.since(t.dayIn(s.startedOn))}`}</p>
            {s.note && <p>{s.note}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

const SOME = 5
function WorkDone({ list, t }) {
  const [all, setAll] = useState(false)
  const done = list.filter((w) => w.state === 'done')
  const row = (w) => (
    <li key={w.id}>
      <p className="did__title">{w.title}</p>
      <p className="did__when">{[w.day && t.day(w.day), w.service].filter(Boolean).join(', ')}</p>
      {w.text && <p>{w.text}</p>}
      {w.link && <a className="link" href={w.link} target="_blank" rel="noopener noreferrer">{t.see}</a>}
    </li>
  )
  const part = (state, title) => {
    const rows = list.filter((w) => w.state === state)
    return rows.length > 0 && <><h3>{title}</h3><ul className="did">{rows.map(row)}</ul></>
  }
  return (
    <section className="works">
      <h2>{t.work}</h2>
      {part('doing', t.doing)}
      {part('next', t.next)}
      {done.length ? <><h3>{t.doneCount(done.length)}</h3><ul className="did">{(all ? done : done.slice(0, SOME)).map(row)}</ul></> : <p className="none">{t.noWork}</p>}
      {done.length > SOME && !all && <button className="btn btn--quiet btn--small" onClick={() => setAll(true)}>{t.all}</button>}
    </section>
  )
}

/* From the first message to today, and the next day to look forward to. */
function Journey({ a, since, months, t }) {
  const met = dayOf(a.since)
  const marks = [[since, t.joined]]
  /* Someone who was a customer before we kept this list: when we met is not known. */
  if (met <= since) marks.unshift([met, a.wroteFirst ? t.firstWrote : t.firstMet])
  for (const s of a.bought) if (s.startedOn && s.state !== 'waiting') marks.push([s.startedOn, t.firstService(s.name)])
  if (months >= 6) marks.push([monthsOn(since, 6), t.sixMonths])
  for (let y = 1; y * 12 <= months; y += 1) marks.push([monthsOn(since, y * 12), t.yearsIn(y)])
  const coming = months < 6 ? [monthsOn(since, 6), t.sixMonths] : [monthsOn(since, (Math.floor(months / 12) + 1) * 12), t.yearsIn(Math.floor(months / 12) + 1)]
  const today = dayOf()
  const past = marks.filter(([d]) => d <= today).sort((x, y) => x[0].localeCompare(y[0]))
  return (
    <section>
      <h2>{t.journey}</h2>
      <ol className="road">
        {past.map(([d, text], i) => <li key={`${d}${text}`} data-now={i === past.length - 1 || undefined}><p>{text}</p><p className="road__day">{t.day(d)}</p></li>)}
        <li data-ahead><p>{coming[1]}</p><p className="road__day">{t.ahead}, {t.day(coming[0])}</p></li>
      </ol>
    </section>
  )
}

/* What a bill or quote is waiting for, in a few words. */
function billState(b, today, t) {
  if (b.state === 'paid') return t.paidOn(t.dayIn(b.paidOn))
  if (b.kind === 'quote') return b.state === 'sent' ? <b>{t.quoteSent}</b> : t.billStates[b.state]
  if (!b.dueOn) return t.billStates[b.state]
  const pay = (b.dueOn < today ? t.late : t.due)(t.dayIn(b.dueOn))
  return <b>{b.state === 'agreed' ? t.agreedDue(pay) : pay}</b>
}

function BillRow({ b, t, again }) {
  const { busy, error, run } = useTask()
  const [said, setSaid] = useState(false)
  const yes = () => run(async () => {
    try {
      await owner.sayYes(b.id, b.amount)
      setSaid(true)
    } finally {
      again()
    }
  })
  return (
    <li>
      <p className="bills__title">{b.title}</p>
      <p className="bills__sum num">{amountWords(b.amount, 'rupees')}</p>
      <p className="bills__sub">{[t[b.kind], b.number, t.day(b.day)].filter(Boolean).join(', ')}</p>
      <p className="bills__state" role={b.kind === 'quote' ? 'status' : undefined}>{billState(said ? { ...b, state: 'agreed' } : b, dayOf(), t)}</p>
      {b.link && <a className="link" href={b.link} target="_blank" rel="noopener noreferrer">{t.see}</a>}
      {b.kind === 'quote' && b.state === 'sent' && !said && (
        <div className="bills__yes"><button className="btn btn--small" disabled={busy} onClick={yes}>{t.quoteYes}<span className="sr-only">: {b.title}</span></button></div>
      )}
      {error && <div className="bills__yes"><Problem>{t.problems[error]}</Problem></div>}
    </li>
  )
}

export function Bills({ list, t, again }) {
  if (!list.length) return null
  return (
    <section>
      <h2>{t.bills}</h2>
      <ul className="bills">{list.map((b) => <BillRow key={b.id} b={b} t={t} again={again} />)}</ul>
    </section>
  )
}

function Ask({ t, text, setText, again }) {
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useTask()
  const send = () => run(async () => { await owner.ask(text); setText(''); setSent(true); again() })
  return (
    <section>
      <h2>{t.need}</h2>
      <p>{t.needHelp}</p>
      <form className="write write--need" onSubmit={(e) => { e.preventDefault(); send() }}>
        <label htmlFor="o-need">{t.needLabel}</label>
        <textarea id="o-need" rows="3" maxLength="1000" required value={text} onChange={(e) => { setSent(false); setText(e.target.value) }} />
        <Problem>{t.problems[error]}</Problem>
        <button className="btn" disabled={busy || !text.trim()}>{t.send}</button>
        <p role="status">{sent && t.sent}</p>
      </form>
    </section>
  )
}
