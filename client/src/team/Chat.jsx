import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { team } from './session'
import { phoneWords, timeWords, titleOf } from './words'
import { Old, Problem, Stuck, useAction, useLoad, useRefresh } from './parts'
import { useDraft, without } from './drafts'

const TYPES = { image: 'Photo', video: 'Video', audio: 'Voice note', document: 'File', sticker: 'Sticker', location: 'Place', contacts: 'Contact', deleted: 'Deleted' }
const said = (m) => (TYPES[m.type] ? [TYPES[m.type], m.text].filter(Boolean).join(': ') : m.text || 'Message')
const NotYet = () => <p className="problem">WhatsApp is not connected yet. Messages will show here once it is.</p>

export function Chats() {
  const { data, error, again } = useLoad(team.chats, [])
  useRefresh(again, 20)
  if (!data) return error ? <Stuck error={error} again={again} /> : <p className="wait">Opening</p>
  return (
    <div className="page">
      <h1>WhatsApp</h1>
      <Old error={error} again={again} />
      {!data.ready && <NotYet />}
      {data.chats.length ? (
        <ul className="rows rows--top">
          {data.chats.map((c) => (
            <li key={c.id}>
              <Link to={`/team/b/${c.id}?see=whatsapp`} className="row">
                <span className="row__name"><span>{titleOf(c)}</span>{c.unread > 0 && <span className="fresh">{c.unread} new</span>}</span>
                <span className="row__sub row__sub--one">{c.last && `${c.last.way === 'out' ? 'You: ' : ''}${said(c.last)}`}</span>
                <span className="row__right">{timeWords(c.at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : data.ready && <p className="none">No messages yet.</p>}
      {data.more && <p className="none">Only the latest {data.chats.length} are shown. Find older ones in Everyone.</p>}
    </div>
  )
}

/* `unsure` has no word here: its `problem` says what we know. */
const STATE = { sending: 'Sending', sent: 'Sent', delivered: 'Delivered', read: 'Read', failed: 'Not sent' }

export default function Chat({ b, me, monthly, look }) {
  const { data, error, again } = useLoad(() => team.messages(b.id), [b.id])
  const [text, setText] = useDraft(`chat:${b.id}`, '')
  const { busy, error: sendError, run } = useAction()
  const list = useRef(null)
  const low = useRef(true)
  const [below, setBelow] = useState(false)
  const newest = data?.messages.at(-1)?.id
  useRefresh(again, 15)
  const down = useCallback(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; low.current = true; setBelow(false) }, [])
  /* Follow the newest message, unless they are reading older ones. */
  useLayoutEffect(() => { if (low.current) down(); else setBelow(true) }, [newest, down])
  /* The page around this still counts them as unread. */
  useEffect(() => { if (data && b.unread > 0) look() }, [data, b.unread, look])
  if (!data) return error ? <Stuck error={error} again={again} /> : <p className="wait">Opening</p>
  const send = (message) => run(async () => {
    const m = await team.write(b.id, message)
    if (message.text && m.state !== 'failed') setText(without(message.text))
    low.current = true
    again()
    return true
  })
  const name = b.ownerName || b.name || 'there'
  return (
    <section className="chat">
      <h2>WhatsApp</h2>
      <Old error={error} again={again} />
      {!data.ready && <NotYet />}
      {data.more && <p className="none">Only the latest {data.messages.length} messages are shown. Older ones are on the phone.</p>}
      {data.messages.length > 0 && (
        <ol className="chat__list" ref={list} tabIndex="0" aria-label={`Messages with ${phoneWords(b.phone)}`}
          onScroll={(e) => { const l = e.currentTarget; low.current = l.scrollHeight - l.scrollTop - l.clientHeight < 40; if (low.current) setBelow(false) }}>
          {data.messages.map((m) => (
            <li key={m.id} data-way={m.way}>
              <p className="chat__said">{said(m)}</p>
              {TYPES[m.type] && m.type !== 'deleted' && m.way === 'in' && <p className="chat__meta">Open it on the phone</p>}
              <p className="chat__meta num">{timeWords(m.at)}{m.way === 'out' && `, ${m.from === 'phone' ? 'from the phone' : m.byName}.${STATE[m.state] ? ` ${STATE[m.state]}` : ''}`}</p>
              {m.problem && <p className="chat__meta"><b>{m.problem}</b></p>}
            </li>
          ))}
        </ol>
      )}
      {below && <button className="btn btn--quiet btn--small" onClick={down}>New message below</button>}
      {data.ready && (data.canWrite ? (
        <form className="write" onSubmit={(e) => { e.preventDefault(); send({ text }) }}>
          <label htmlFor="c-text">Your answer</label>
          <textarea id="c-text" rows="3" maxLength="4000" required value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn btn--small" disabled={busy || !text.trim()}>{busy ? 'Sending' : 'Send'}</button>
        </form>
      ) : (
        <div className="side">
          <p>WhatsApp lets you write freely for 24 hours after they write to you. Until they do, you can send this ready message:</p>
          <p className="line__said">Hello {name}, this is eZentix about what you asked us. Reply here and we will answer you.</p>
          {text && <p className="none">You had started writing: “{text}”</p>}
          <div className="acts"><button className="btn btn--small" disabled={busy} onClick={() => send({ template: 'follow_up' })}>Send it</button></div>
        </div>
      ))}
      {data.ready && b.stage === 'sold' && me.role === 'admin' && <Monthly b={b} monthly={monthly} look={look} busy={busy} onSend={() => send({ template: 'monthly_numbers' })} />}
      <Problem>{sendError}</Problem>
    </section>
  )
}

/* Their money goes out with this, so it is read first. */
function Monthly({ b, monthly, look, busy, onSend }) {
  const [open, setOpen] = useState(false)
  if (!open) return <button className="btn btn--quiet btn--small" onClick={() => { look(); setOpen(true) }}>Send their latest numbers</button>
  return (
    <div className="side" role="group" aria-label="Send their latest numbers">
      {monthly ? <><p>This goes to {phoneWords(b.phone)} on WhatsApp:</p><p className="line__said">{monthly}</p></> : <p>There are no numbers to send yet. Write down a month under Numbers first.</p>}
      <div className="acts">
        {monthly && <button className="btn btn--small" disabled={busy} onClick={() => onSend().then((ok) => ok && setOpen(false))}>{busy ? 'Sending' : 'Send it'}</button>}
        <button className="btn btn--quiet btn--small" autoFocus onClick={() => setOpen(false)}>{monthly ? 'Do not send' : 'Close'}</button>
      </div>
    </div>
  )
}
