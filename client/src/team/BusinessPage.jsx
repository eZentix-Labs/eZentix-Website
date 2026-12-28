import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { measureName } from '../account/strings'
import { team } from './session'
import { STAGES, TIMES, addDays, dayInText, dayOf, dayWords, monthWords, phoneWords, sourceName, stageName, timeWords, titleOf, withDays } from './words'
import Chat from './Chat'
import { Numbers, Records } from './Records'
import { Choose, Field, Old, Problem, Stuck, Sure, Tick, useAction, useLoad, useRefresh } from './parts'
import { useDraft, useEdits, without } from './drafts'

const TABS = [['', 'Talks'], ['whatsapp', 'WhatsApp'], ['work', 'Services and work'], ['numbers', 'Numbers'], ['bills', 'Bills']]

/* What this page shows for a field, in the words the server compares with, so
   that nobody undoes a colleague's change without knowing. */
const shown = {
  stage: (b) => b.stage,
  nextCall: (b) => b.nextCall ?? '',
  demo: (b) => (b.demo ? [b.demo.day, b.demo.time, b.demo.confirmed].join(' ') : ''),
  assignedTo: (b) => String(b.assignedTo?.id ?? ''),
  soldOn: (b) => (b.soldAt ? dayOf(b.soldAt) : ''),
}

/* Each part of the page saves by itself and shows its own error beside the
   button that was pressed. */
function useChange(b, again) {
  const { busy, error, run } = useAction()
  const change = (c, before = Object.fromEntries(Object.keys(c).filter((k) => shown[k]).map((k) => [k, shown[k](b)])), onClash) => run(async () => {
    try {
      await team.change(b.id, { ...c, before })
    } catch (err) {
      if (err.status === 412) { onClash?.(); again() }
      throw err
    }
    /* Until the newest is here, a second change would look like a colleague's. */
    await again()
    return true
  })
  return { busy, error, change }
}

export default function BusinessPage({ me }) {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const opened = useRef(null)
  const { data, error, again } = useLoad(async () => {
    const got = await team.open(id, opened.current === id)
    opened.current = id
    return got
  }, [id])
  useRefresh(again, 60)
  const people = useLoad(team.people, [])
  const b = data?.business
  const tabs = TABS.filter(([k]) => k !== 'bills' || me.role === 'admin')
  const tab = tabs.find(([k]) => k === params.get('see'))?.[0] ?? ''
  const bar = useRef(null)
  const ready = Boolean(b) && String(b.id) === id
  /* The chosen tab may be past the edge of a phone. */
  useEffect(() => {
    const on = bar.current?.querySelector('[aria-pressed="true"]')
    if (on) bar.current.scrollLeft = on.offsetLeft - bar.current.offsetLeft - (bar.current.clientWidth - on.offsetWidth) / 2
  }, [tab, ready])

  if (!ready || error?.status === 404) {
    if (error?.status === 404) return <div className="page"><h1>Not in your list</h1><p>They were deleted, or someone else looks after them now.</p><Link className="link" to="/team/all">Back to everyone</Link></div>
    return error ? <div className="page"><h1>Could not open this</h1><Stuck error={error} again={again} /></div> : <p className="wait">Opening</p>
  }

  return (
    <div className="page biz">
      <div className="biz__main">
        <header className="biz__head">
          <h1>{titleOf(b)}</h1>
          <p>{[b.name && b.ownerName, b.type, b.area].filter(Boolean).join(', ')}</p>
          <p className="biz__phone num">{phoneWords(b.phone)}</p>
          <div className="acts">
            <a className="btn" href={`tel:+${b.phone}`}>Call</a>
            <a className="btn btn--quiet" href={`https://wa.me/${b.phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          </div>
        </header>
        <Old error={error} again={again} />
        <div className="steps-pick" role="group" aria-label="Show" ref={bar}>
          {tabs.map(([k, name]) => <button key={k} aria-pressed={tab === k} onClick={() => setParams(k ? { see: k } : {}, { replace: true })}>{name}{k === 'whatsapp' && tab !== k && b.unread > 0 && <> <span className="num">{b.unread}</span></>}</button>)}
        </div>
        {tab === '' && <><Stage b={b} again={again} /><Write id={id} onDone={again} /><History entries={data.entries} /></>}
        {tab === 'whatsapp' && <Chat b={b} me={me} monthly={data.monthly} look={again} />}
        {tab === 'work' && <><Records key="services" id={id} kind="services" items={data.bought} again={again} /><Records key="work" id={id} kind="work" items={data.work} again={again} /></>}
        {tab === 'numbers' && <Numbers id={id} me={me} measures={data.measures} again={again} />}
        {tab === 'bills' && <Records key="bills" id={id} kind="bills" items={data.bills} again={again} />}
      </div>
      <aside className="biz__side">
        <NextCall b={b} again={again} />
        <Demo b={b} again={again} />
        {me.role === 'admin' && people.data && <Who b={b} people={people.data} again={again} />}
        <Details b={b} me={me} again={again} />
        <dl className="facts">
          <div><dt>Came from</dt><dd>{sourceName(b.source)}</dd></div>
          <div><dt>First contact</dt><dd>{dayWords(dayOf(b.createdAt))}</dd></div>
          {b.soldAt && <div><dt>{b.stage === 'sold' ? 'Customer since' : 'Was a customer from'}</dt><dd>{dayWords(dayOf(b.soldAt))}</dd></div>}
          <div><dt>Has opened their account</dt><dd>{b.signedInOnce ? 'Yes' : 'Not yet'}</dd></div>
          <div><dt>Offers on WhatsApp</dt><dd>{b.offersOk ? 'Said yes' : 'Has not agreed'}</dd></div>
        </dl>
        {b.stage === 'sold' && <Since b={b} again={again} />}
        {me.role === 'admin' && <Remove b={b} />}
      </aside>
    </div>
  )
}

function Stage({ b, again }) {
  const { busy, error, change } = useChange(b, again)
  const [losing, setLosing] = useState(false)
  const [back, setBack] = useState('')
  const [why, setWhy] = useDraft(`lost:${b.id}`, '')
  const early = (s) => s !== 'sold' && s !== 'lost'
  const pick = (s) => {
    setLosing(false)
    setBack('')
    if (s === b.stage) return
    if (s === 'lost') setLosing(true)
    else if (b.soldAt && !early(b.stage) && early(s)) setBack(s)
    else change({ stage: s })
  }
  const goBack = (keepCustomer) => change({ stage: back, keepCustomer }).then((ok) => ok && setBack(''))
  const chosen = losing ? 'lost' : back || b.stage
  return (
    <section aria-label="Where it stands">
      <div className="steps-pick steps-pick--big" role="group">
        {STAGES.map(([s, name]) => <button key={s} disabled={busy} aria-pressed={chosen === s} onClick={() => pick(s)}>{name}</button>)}
      </div>
      {losing && (
        <form className="inline" onSubmit={(e) => { e.preventDefault(); change({ stage: 'lost', lostReason: why }).then((ok) => { if (ok) { setLosing(false); setWhy('') } }) }}>
          <Field id="b-why" label="Why did we lose them?" type="text" autoFocus required maxLength="200" value={why} onChange={(e) => setWhy(e.target.value)} />
          <div className="acts"><button className="btn btn--small" disabled={busy}>Save</button><button type="button" className="btn btn--quiet btn--small" onClick={() => setLosing(false)}>Keep as {stageName(b.stage)}</button></div>
        </form>
      )}
      {back && (
        <div className="inline" role="group" aria-label="Were they really a customer?">
          <p>They are down as a customer since {dayInText(dayOf(b.soldAt))}. Was that a mistake?</p>
          <div className="acts">
            <button className="btn btn--small" autoFocus disabled={busy} onClick={() => goBack(false)}>Yes, a mistake</button>
            <button className="btn btn--quiet btn--small" disabled={busy} onClick={() => goBack(true)}>No, they were a customer</button>
            <button className="btn btn--quiet btn--small" disabled={busy} onClick={() => setBack('')}>Keep as {stageName(b.stage)}</button>
          </div>
        </div>
      )}
      <Problem>{error}</Problem>
      {b.stage === 'lost' && b.lostReason && <p className="none">Lost because: {b.lostReason}</p>}
    </section>
  )
}

function Write({ id, onDone }) {
  const [text, setText] = useDraft(`note:${id}`, '')
  const [shared, setShared] = useDraft(`share:${id}`, false)
  const { busy, error, run } = useAction()
  const save = () => run(async () => { await team.note(id, text, shared); setText(without(text)); setShared(false); onDone() })
  return (
    <form className="write" onSubmit={(e) => { e.preventDefault(); save() }}>
      <label htmlFor="b-note">Write down what happened</label>
      <textarea id="b-note" rows="3" maxLength="2000" required value={text} onChange={(e) => setText(e.target.value)} />
      <Tick id="b-share" checked={shared} onChange={(e) => setShared(e.target.checked)}>The owner can see this in their account</Tick>
      <Problem>{error}</Problem>
      <button className="btn btn--small" disabled={busy || !text.trim()}>Save</button>
    </form>
  )
}

/* Lines about a number carry its short name and a plain month. */
const lineWords = (e) => withDays(e.key ? e.text.replace(e.key, measureName(e.key)).replace(/\b\d{4}-\d{2}\b(?!-)/g, (m) => monthWords(m)) : e.text)

const ASKED = { booking: 'Asked for a demo', quote: 'Asked for a price', question: 'Wrote to us', request: 'Asked for something in their account' }
function History({ entries }) {
  return (
    <section>
      <h2>So far</h2>
      <ol className="line">
        {entries.map((e) => (
          <li key={e.id} data-kind={e.kind}>
            <p className="line__at"><span className="num">{timeWords(e.at)}</span>{e.byName && `, ${e.byName}`}{e.shared && e.kind === 'note' && ', shown to the owner'}</p>
            {e.form ? (
              <>
                <p>{ASKED[e.form.kind] ?? ASKED.question}</p>
                <p className="line__said">{[
                  [e.form.name, e.form.business, e.form.type, e.form.area].filter(Boolean).join(', '),
                  e.form.demoDay && `For ${dayInText(e.form.demoDay)}${e.form.demoTime ? `, ${e.form.demoTime.toLowerCase()}` : ''}`,
                  e.form.services?.length > 0 && `Wants: ${e.form.services.join(', ')}`,
                  e.form.message,
                ].filter(Boolean).join('\n')}</p>
              </>
            ) : <p className="line__text">{lineWords(e)}</p>}
          </li>
        ))}
      </ol>
    </section>
  )
}

const QUICK = [['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]]
/* Two years ahead is the furthest the server takes. */
const furthest = () => addDays(dayOf(), 730)

function NextCall({ b, again }) {
  const { busy, error, change } = useChange(b, again)
  const [day, setDay] = useState('')
  const today = dayOf()
  return (
    <section className="side">
      <h2>Next call</h2>
      <p>{b.nextCall ? `${dayWords(b.nextCall)}${b.nextCall < today ? ', late' : ''}` : 'Not set'}</p>
      <div className="quick">
        {/* Counted from the moment of the tap: the page may be open since yesterday. */}
        {QUICK.map(([t, n]) => <button key={n} className="btn btn--quiet btn--small" disabled={busy} onClick={() => change({ nextCall: addDays(dayOf(), n) })}>{t}</button>)}
        {b.nextCall && <button className="btn btn--quiet btn--small" disabled={busy} onClick={() => change({ nextCall: null })}>Call done</button>}
      </div>
      <form className="foll__add" onSubmit={(e) => { e.preventDefault(); change({ nextCall: day }).then((ok) => ok && setDay('')) }}>
        <Field id="b-call" label="Or pick a day" type="date" required min={today} max={furthest()} value={day} onChange={(e) => setDay(e.target.value)} />
        <button className="btn btn--small" disabled={busy || !day}>Set</button>
      </form>
      <Problem>{error}</Problem>
    </section>
  )
}

function Demo({ b, again }) {
  const { busy, error, change } = useChange(b, again)
  const [day, setDay] = useState(b.demo?.day ?? '')
  const [time, setTime] = useState(b.demo?.time || 'Morning')
  useEffect(() => { setDay(b.demo?.day ?? ''); setTime(b.demo?.time || 'Morning') }, [b.demo?.day, b.demo?.time])
  const same = b.demo?.confirmed && b.demo.day === day && (b.demo.time || 'Morning') === time
  const over = b.demo && b.demo.day < dayOf()
  const at = b.demo && `${dayInText(b.demo.day)}${b.demo.time ? `, ${b.demo.time.toLowerCase()}` : ''}`
  return (
    <section className="side">
      <h2>Demo</h2>
      <p>{!b.demo ? 'Not booked' : over ? `Was ${b.demo.confirmed ? 'fixed' : 'asked'} for ${at}. Did it happen?` : b.demo.confirmed ? `Fixed for ${at}` : `They asked for ${at}`}</p>
      {over && <div className="acts"><button className="btn btn--small" disabled={busy} onClick={() => change({ demo: null, demoDone: true })}>Yes, demo done</button></div>}
      <form onSubmit={(e) => { e.preventDefault(); change({ demo: { day, time, confirmed: true } }) }}>
        <div className="two">
          <Field id="b-demo" label={over ? 'New day' : 'Day'} type="date" required min={dayOf()} max={furthest()} value={day} onChange={(e) => setDay(e.target.value)} />
          <Choose id="b-time" label="Time" value={time} onChange={(e) => setTime(e.target.value)} options={(TIMES.includes(time) ? TIMES : [time, ...TIMES]).map((t) => [t, t])} />
        </div>
        <div className="acts">
          <button className={`btn btn--small${over ? ' btn--quiet' : ''}`} disabled={busy || !day || same}>Fix this demo</button>
          {b.demo && <button type="button" className="btn btn--quiet btn--small" disabled={busy} onClick={() => change({ demo: null })}>Cancel it</button>}
        </div>
      </form>
      <Problem>{error}</Problem>
    </section>
  )
}

function Who({ b, people, again }) {
  const { busy, error, change } = useChange(b, again)
  return (
    <div className="side">
      <Choose id="b-who" label="Who looks after them" value={b.assignedTo?.id ?? ''} disabled={busy} onChange={(e) => change({ assignedTo: e.target.value || null })}
        options={[['', 'Nobody yet'], ...people.filter((p) => p.active || p.id === b.assignedTo?.id).map((p) => [p.id, p.name])]} />
      <Problem>{error}</Problem>
    </div>
  )
}

function Details({ b, me, again }) {
  const { busy, error, change } = useChange(b, again)
  const [saved, setSaved] = useState(false)
  const f = useEdits(`details:${b.id}`, { phone: phoneWords(b.phone), ownerName: b.ownerName, name: b.name, type: b.type, area: b.area, services: b.services.join(', ') })
  const on = (k) => ({ value: f.value(k), onChange: (e) => { setSaved(false); f.set({ [k]: e.target.value }) } })
  const save = async () => {
    const c = f.changes()
    if ('services' in c) c.services = c.services.split(',').map((s) => s.trim()).filter(Boolean)
    if (await change(c, f.before(), f.seen)) { f.saved(); setSaved(true) }
  }
  return (
    <details className="side">
      <summary>Change their details{f.dirty && <span className="fresh">Not saved</span>}</summary>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        {me.role === 'admin' && <Field id="b-phone" label="Phone number" hint="They sign in with this number too" type="tel" required {...on('phone')} />}
        <Field id="b-owner" label="Owner’s name" type="text" maxLength="80" {...on('ownerName')} />
        <Field id="b-name" label="Business name" type="text" maxLength="120" {...on('name')} />
        <Field id="b-type" label="Kind of business" type="text" maxLength="60" {...on('type')} />
        <Field id="b-area" label="Place" type="text" maxLength="80" {...on('area')} />
        <Field id="b-serv" label="What they want" hint="Put a comma between each" type="text" {...on('services')} />
        <Problem>{error}</Problem>
        {saved && !f.dirty && <p role="status">Saved.</p>}
        <button className="btn btn--small" disabled={busy || !f.dirty}>Save</button>
      </form>
    </details>
  )
}

/* For someone who joined before this list did. */
function Since({ b, again }) {
  const { busy, error, change } = useChange(b, again)
  const now = dayOf(b.soldAt)
  const [day, setDay] = useState(now)
  useEffect(() => setDay(now), [now])
  return (
    <details className="side">
      <summary>Change customer since</summary>
      <form onSubmit={(e) => { e.preventDefault(); change({ soldOn: day }) }}>
        <Field id="b-since" label="The day they joined us" hint="The owner sees this day in their account" type="date" required min="2000-01-01" max={dayOf()} value={day} onChange={(e) => setDay(e.target.value)} />
        <Problem>{error}</Problem>
        <button className="btn btn--small" disabled={busy || !day || day === now}>Save</button>
      </form>
    </details>
  )
}

function Remove({ b }) {
  const go = useNavigate()
  const { busy, error, run } = useAction()
  const [jobs, setJobs] = useState([])
  const look = useCallback(() => { team.candidates().then((d) => setJobs(d.candidates.filter((c) => c.phone === b.phone)), () => {}) }, [b.phone])
  return (
    <Sure label="Delete their details" busy={busy} onAsk={look} yes="Yes, delete" no="Keep them"
      ask={`Delete everything about ${titleOf(b)}, with their account and history? This cannot be undone.`}
      onYes={() => run(async () => { await team.remove(b.id); go('/team/all', { replace: true }); return true })}>
      {jobs.length > 0 && <p>The same number also sent a job form as {[...new Set(jobs.map((c) => c.name))].join(', ')}. That stays until it is deleted under Jobs.</p>}
      <Problem>{error}</Problem>
    </Sure>
  )
}
