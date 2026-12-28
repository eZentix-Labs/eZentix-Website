import { useState } from 'react'
import { team } from './session'
import { dayInText, dayOf, phoneWords, timeWords, titleOf } from './words'
import { Choose, Field, Old, Problem, Sure, useAction, useLoad, useRefresh } from './parts'
import { useEdits } from './drafts'

const STATES = [['new', 'New'], ['called', 'Called'], ['placed', 'Got a job'], ['no', 'Not now']]

/* People who filled in the job form. */
export default function Jobs() {
  const { data, error, again } = useLoad(team.candidates, [])
  useRefresh(again, 60)
  const [find, setFind] = useState('')
  if (!data) return error ? <Problem>{error.message}</Problem> : <p className="wait">Opening</p>
  const q = find.trim().toLowerCase()
  const rows = data.candidates.filter((c) => [c.name, c.role, c.area, c.phone].some((v) => v.toLowerCase().includes(q)))
  return (
    <div className="page">
      <h1>Looking for work</h1>
      <Old error={error} again={again} />
      <input id="j-find" type="search" className="find find--top" aria-label="Find by name, work or place" placeholder="Name, work or place" value={find} onChange={(e) => setFind(e.target.value)} />
      {rows.length ? <ul className="rows">{rows.map((c) => <Person key={c.id} c={c} all={data} again={again} />)}</ul> : <p className="none">{q ? 'Nobody matches that.' : 'Nobody has filled in the form yet.'}</p>}
      {data.more && <p className="none">Only the latest 500 are shown.</p>}
    </div>
  )
}

function Person({ c, all, again }) {
  const note = useEdits(`job:${c.id}`, { note: c.note })
  const { busy, error, run } = useAction()
  const change = (x) => run(async () => { await team.changeCandidate(c.id, x); again(); return true })
  const facts = [['Work', c.role], ['Has done it for', c.years], ['Last job', c.lastJob], ['Lives', c.area], ['Speaks', c.languages.join(', ')], ['Wants a month', c.pay], ['Can start', c.start]].filter(([, v]) => v)
  return (
    <li>
      <details className="person">
        <summary className="row">
          <span className="row__name">{c.name}{c.state === 'new' && <span className="fresh">New</span>}</span>
          <span className="row__sub">{[c.role, c.area].filter(Boolean).join(', ')}</span>
          <span className="row__right">{c.state === 'new' ? timeWords(c.at) : STATES.find(([s]) => s === c.state)[1]}</span>
        </summary>
        <div className="person__in">
          <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {c.about && <p className="line__said">{c.about}</p>}
          <div className="acts"><a className="btn btn--small" href={`tel:+${c.phone}`}>Call {phoneWords(c.phone)}</a><a className="btn btn--quiet btn--small" href={`https://wa.me/${c.phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></div>
          <Choose label="Where is it?" options={STATES} value={c.state} disabled={busy} onChange={(e) => change({ state: e.target.value })} />
          <form className="foll__add" onSubmit={(e) => { e.preventDefault(); change({ note: note.value('note') }).then((ok) => ok && note.saved()) }}><Field label="Note" type="text" maxLength="1000" value={note.value('note')} onChange={(e) => note.set({ note: e.target.value })} /><button className="btn btn--small" disabled={busy || !note.dirty}>Save</button></form>
          <Problem>{error}</Problem>
          <Delete c={c} all={all} busy={busy} onYes={() => run(async () => { await team.removeCandidate(c.id); note.drop(); again(); return true })} />
        </div>
      </details>
    </li>
  )
}

/* Everything sent from this number goes, so say whose that is. */
function Delete({ c, all, busy, onYes }) {
  const [lead, setLead] = useState(null)
  const others = all.candidates.filter((x) => x.phone === c.phone && x.id !== c.id)
  const look = () => team.list({ q: c.phone }).then((d) => setLead(d.businesses.find((b) => b.phone === c.phone) ?? null), () => {})
  return (
    <Sure label="Delete their details" busy={busy} onAsk={look} onYes={onYes} yes="Yes, delete" no="Keep"
      ask={`Delete every job form sent from ${phoneWords(c.phone)}? This cannot be undone.`}>
      <p>{others.length || all.more ? 'That is:' : `That is only ${c.name}.`}</p>
      {(others.length > 0 || all.more) && <ul className="sure__list">{[c, ...others].map((x) => <li key={x.id}>{x.name}, {x.role || 'no work named'}, sent {dayInText(dayOf(x.at))}</li>)}{all.more && <li>and any older form from this number</li>}</ul>}
      {lead && <p>The same number is also in Everyone as {titleOf(lead)}. That stays until an admin deletes it there.</p>}
    </Sure>
  )
}
