import { useState } from 'react'
import { team } from './session'
import { Choose, Field, Old, Problem, Sure, useAction, useFirstField, useLoad, useRefresh } from './parts'
import { useDraft } from './drafts'

const ROLES = [['staff', 'Sees only who they look after'], ['admin', 'Sees everything']]
const EMPTY = { name: '', email: '', password: '', role: 'staff' }

export default function People({ me, onLeave }) {
  const { data, error, again } = useLoad(team.people, [])
  useRefresh(again, 120)
  const [f, setF] = useDraft('person', EMPTY)
  const add = useAction()
  const boss = me.role === 'admin'
  const on = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  return (
    <div className="page page--narrow">
      <h1>Team</h1>
      {data ? <Old error={error} again={again} /> : <Problem>{error?.message}</Problem>}
      <ul className="rows">{data?.map((p) => <Member key={p.id} p={p} me={me} again={again} />)}</ul>
      {boss && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); add.run(async () => { await team.addPerson(f); setF(EMPTY); again() }) }}>
          <h2>Add a team member</h2>
          <Field id="p-name" label="Name" type="text" required {...on('name')} />
          <Field id="p-email" label="Email" type="email" required autoComplete="off" {...on('email')} />
          <Field id="p-pass" label="First password" hint="At least 10 characters. Give it to them yourself. They choose their own when they sign in" type="text" autoComplete="off" required minLength="10" {...on('password')} />
          <Choose id="p-role" label="What can they see?" options={ROLES} {...on('role')} />
          <Problem>{add.error}</Problem>
          <button className="btn" disabled={add.busy}>Add</button>
        </form>
      )}
      <Mine />
      <button className="plain people__out" onClick={onLeave}>Sign out</button>
    </div>
  )
}

function Member({ p, me, again }) {
  const [open, setOpen] = useState(false)
  const { busy, error, run } = useAction()
  const mine = p.id === me.id
  const boss = me.role === 'admin'
  const flip = () => run(async () => { await team.setActive(p.id, !p.active); again(); return true })
  return (
    <li className="member">
      <div className="row row--person">
        <span className="row__name">{p.name}{mine && ' (you)'}</span>
        <span className="row__sub">{!p.active ? 'Login closed' : boss ? [ROLES.find(([r]) => r === p.role)?.[1], p.mustChange && 'Has not chosen their own password yet'].filter(Boolean).join('. ') : ''}</span>
        {boss && !mine && <button className="btn btn--quiet btn--small" aria-expanded={open} aria-label={`Login of ${p.name}`} onClick={() => setOpen(!open)}>{open ? 'Done' : 'Login'}</button>}
      </div>
      {open && (
        <div className="member__in">
          {p.active && <Reset p={p} again={again} />}
          {p.active
            ? <Sure label="Close login" ask={`Close the login of ${p.name}? They are signed out everywhere at once. You can open it again.`} yes="Yes, close it" no="Keep it open" busy={busy} onYes={flip} />
            : <button className="btn btn--small" disabled={busy} onClick={flip}>Open login</button>}
          <Problem>{error}</Problem>
        </div>
      )}
    </li>
  )
}

/* Someone forgot theirs. */
function Reset({ p, again }) {
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()
  return (
    <form className="stack stack--tight" onSubmit={(e) => { e.preventDefault(); run(async () => { await team.resetPassword(p.id, password); setPassword(''); setDone(true); again() }) }}>
      <Field label="Give them a new password" hint="At least 10 characters. Tell them yourself. They choose their own when they sign in" type="text" autoComplete="off" required minLength="10" value={password} onChange={(e) => { setPassword(e.target.value); setDone(false) }} />
      <Problem>{error}</Problem>
      {done && <p role="status">Saved. The old password no longer works.</p>}
      <button className="btn btn--small" disabled={busy}>Save password</button>
    </form>
  )
}

function Mine() {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  if (open) return <section className="stack"><h2>Change your password</h2><NewPassword onDone={() => { setOpen(false); setDone(true) }} onClose={() => setOpen(false)} /></section>
  return (
    <div className="mine">
      {done && <p role="status">Your password is changed. Your other phones and computers are signed out.</p>}
      <button className="btn btn--quiet btn--small" onClick={() => { setOpen(true); setDone(false) }}>Change your password</button>
    </div>
  )
}

/* first: they signed in with a password an admin gave them. */
export function NewPassword({ first, current: known = '', onDone, onClose }) {
  const [current, setCurrent] = useState(known)
  const [password, setPassword] = useState('')
  const [see, setSee] = useState(false)
  const { busy, error, run } = useAction()
  const form = useFirstField()
  const type = see ? 'text' : 'password'
  return (
    <form ref={form} className="stack stack--tight" onSubmit={(e) => { e.preventDefault(); run(async () => onDone(await team.changePassword(current, password))) }}>
      {first && <p>The one you have was given to you by an admin. Pick one that only you know.</p>}
      {!known && <Field id="w-now" label={first ? 'The password you were given' : 'Password you use now'} type={type} autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />}
      <Field id="w-new" label="New password" hint="At least 10 characters" type={type} autoComplete="new-password" required minLength="10" value={password} onChange={(e) => setPassword(e.target.value)} />
      <label className="tickbox"><input type="checkbox" checked={see} onChange={(e) => setSee(e.target.checked)} /><span>Show what I type</span></label>
      <Problem>{error}</Problem>
      <div className="acts">
        <button className="btn" disabled={busy}>Save password</button>
        {onClose && <button type="button" className="btn btn--quiet" onClick={onClose}>Close</button>}
      </div>
    </form>
  )
}
