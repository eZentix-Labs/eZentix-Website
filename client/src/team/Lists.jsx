import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { team } from './session'
import { STAGES, dayInText, dayOf, dayWords, phoneWords, stageName, timeWords, titleOf } from './words'
import { Old, Stuck, useLoad, useRefresh } from './parts'

/* New enquiries should show up without anyone pulling the page down. */
function useBusinesses(ask) {
  const got = useLoad(() => team.list(ask), [JSON.stringify(ask)])
  useRefresh(got.again, 60)
  return got
}

const Row = ({ b, right, mark = true }) => (
  <li>
    <Link to={`/team/b/${b.id}`} className="row">
      <span className="row__name"><span>{titleOf(b)}</span>{mark && (b.unseen || b.unread > 0) && <span className="fresh">New message</span>}</span>
      <span className="row__sub">{[b.name && b.ownerName, b.type, b.area].filter(Boolean).join(', ') || phoneWords(b.phone)}</span>
      <span className="row__right">{right}</span>
    </Link>
  </li>
)

function Group({ title, rows, none, right, mark = false }) {
  return (
    <section className="group">
      <h2>{title} {rows.length > 0 && <span className="num count">{rows.length}</span>}</h2>
      {rows.length ? <ul className="rows">{rows.map((b) => <Row key={b.id} b={b} right={right(b)} mark={mark} />)}</ul> : <p className="none">{none}</p>}
    </section>
  )
}

/* When the message that nobody has read came in. */
const wroteAt = (b) => [b.unseen && b.lastEnquiryAt, b.unread > 0 && b.lastInAt].filter(Boolean).sort().at(-1) ?? b.lastEnquiryAt ?? b.createdAt
const demoLine = (b) => <>{dayWords(b.demo.day)}{b.demo.time && `, ${b.demo.time.toLowerCase()}`}{!b.demo.confirmed && <b> {b.demo.day < dayOf() ? 'Was never fixed' : 'Not fixed yet'}</b>}</>

const TODAY = { for: 'today' }
export function Today({ me }) {
  const { data, error, again } = useBusinesses(TODAY)
  if (!data) return error ? <Stuck error={error} again={again} /> : <p className="wait">Opening</p>
  const today = dayOf()
  const open = data.businesses.filter((b) => b.stage !== 'lost')
  const byDemo = (a, b) => a.demo.day.localeCompare(b.demo.day)
  const fresh = open.filter((b) => b.unseen || b.unread > 0 || b.stage === 'new').sort((a, b) => wroteAt(b).localeCompare(wroteAt(a)))
  const calls = open.filter((b) => b.nextCall && b.nextCall <= today).sort((a, b) => a.nextCall.localeCompare(b.nextCall))
  const demos = open.filter((b) => b.demo && b.demo.day >= today).sort(byDemo)
  const missed = open.filter((b) => b.demo && b.demo.day < today && ['new', 'talking', 'demo'].includes(b.stage)).sort(byDemo)
  const loose = me.role === 'admin' ? open.filter((b) => !b.assignedTo && b.stage !== 'sold' && !fresh.includes(b)) : []
  const busy = fresh.length + calls.length + missed.length + demos.filter((b) => b.demo.day === today).length > 0
  return (
    <div className="page">
      <div className="page__head"><h1>{busy ? 'To do today' : 'All clear today'}</h1><Link to="/team/add" className="btn btn--small">Add someone</Link></div>
      <Old error={error} again={again} />
      <div className="today">
        <Group title="Wrote to us" mark rows={fresh} none="No new messages." right={(b) => timeWords(wroteAt(b))} />
        <Group title="Call back" rows={calls} none="No calls due." right={(b) => (b.nextCall < today ? <b>Late, {dayInText(b.nextCall)}</b> : 'Today')} />
        <Group title="Demos" rows={demos} none="No demos coming up." right={demoLine} />
        {missed.length > 0 && <Group title="Demo day has passed" rows={missed} none="" right={demoLine} />}
        {loose.length > 0 && <Group title="With nobody" rows={loose} none="" right={(b) => stageName(b.stage)} />}
      </div>
      {data.more && <p className="none">There are more than fit here. Look in Everyone too.</p>}
    </div>
  )
}

/* The search and step last used, so that coming back finds the same list. */
let last = ''
export const lastList = { get: () => last, forget: () => { last = '' } }

const PAGE = 500
export function Everyone() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const stage = STAGES.some(([s]) => s === params.get('step')) ? params.get('step') : ''
  const [typed, setTyped] = useState(q)
  const [show, setShow] = useState(PAGE)
  const put = (change) => setParams((now) => Object.fromEntries(Object.entries({ q: now.get('q'), step: now.get('step'), ...change }).filter(([, v]) => v)), { replace: true })
  useEffect(() => { last = params.size ? `?${params}` : '' }, [params])
  /* The address changed by itself: "Everyone" in the bar clears the search. */
  useEffect(() => { setTyped((t) => (t.trim() === q ? t : q)) }, [q])
  useEffect(() => {
    if (typed.trim() === q) return undefined
    const t = setTimeout(() => put({ q: typed.trim() }), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed])
  const { data, error, again } = useBusinesses({ q, stage, show })
  const rows = data?.businesses ?? []
  const count = (s) => (s ? data?.counts[s] ?? 0 : Object.values(data?.counts ?? {}).reduce((a, n) => a + n, 0))
  return (
    <div className="page">
      <div className="page__head"><h1>Everyone</h1><Link to="/team/add" className="btn btn--small">Add someone</Link></div>
      <input id="t-find" type="search" className="find" aria-label="Find by name, place or phone" placeholder="Name, place or phone" value={typed} onChange={(e) => setTyped(e.target.value)} />
      <div className="steps-pick" role="group" aria-label="Show only">
        {[['', 'All'], ...STAGES].map(([id, name]) => <button key={id} aria-pressed={stage === id} onClick={() => { setShow(PAGE); put({ step: id }) }}>{name} {data && <span className="num">{count(id)}</span>}</button>)}
      </div>
      {data ? <Old error={error} again={again} /> : error ? <Stuck error={error} again={again} /> : <p className="wait">Opening</p>}
      {data && (rows.length
        ? <ul className="rows">{rows.map((b) => <Row key={b.id} b={b} right={<>{stageName(b.stage)}{b.assignedTo && <span>, {b.assignedTo.name}</span>}</>} />)}</ul>
        : <p className="none">{q || stage ? 'Nobody matches that.' : 'Nobody here yet.'}</p>)}
      {data?.more && <div className="more"><p className="none">The latest <span className="num">{rows.length}</span> are shown.</p>{show < 5000 ? <button className="btn btn--quiet btn--small" onClick={() => setShow(show + PAGE)}>Show more</button> : <p className="none">Search to find older ones.</p>}</div>}
    </div>
  )
}
