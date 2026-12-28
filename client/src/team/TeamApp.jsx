import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { team } from '../api/client'
import Logo from '../components/Logo'
import { Field, Problem, useAction } from './parts'
import { forgetDrafts, useAskBeforeClosing } from './drafts'
import { onGone, sayBack } from './session'
import { Everyone, Today, lastList } from './Lists'
import BusinessPage from './BusinessPage'
import AddBusiness from './AddBusiness'
import { Chats } from './Chat'
import Jobs from './Jobs'
import People, { NewPassword } from './People'
import '../styles/app.css'

/* The team's side, at /team. */
export default function TeamApp() {
  const [me, setMe] = useState(null)
  const [state, setState] = useState(team.signedIn() ? 'checking' : 'out')
  const [gone, setGone] = useState(false)
  const [error, setError] = useState('')
  const { pathname } = useLocation()
  const leave = useCallback(() => { team.signOut(); forgetDrafts(); lastList.forget(); setMe(null); setGone(false); setState('out') }, [])
  const check = useCallback(() => {
    team.me().then((u) => { setMe(u); setState('in') }, (err) => {
      if (err.status === 401) return leave()
      setError(err.message)
      return setState('stuck')
    })
  }, [leave])
  useEffect(() => { if (state === 'checking') check() }, [state, check])
  useEffect(() => onGone(() => setGone(true)), [])
  useAskBeforeClosing()

  if (state === 'out') return <main id="main" className="app"><section className="door"><Door onDone={(u) => { setMe(u); setState('in') }} /></section></main>
  if (state === 'stuck') return <main id="main" className="app"><section className="door"><h1>Cannot open the list</h1><p>{error}</p><button className="btn" onClick={() => setState('checking')}>Try again</button></section></main>
  if (state === 'checking') return <main id="main" className="app"><p className="wait">Opening</p></main>
  if (me.mustChange && !gone) return <main id="main" className="app"><section className="door"><h1>Choose your own password</h1><NewPassword first onDone={setMe} /><button className="plain" onClick={leave}>Sign out</button></section></main>

  /* Someone else signing in here must not find the last person's writing. */
  const back = (u) => { if (u.id !== me.id) { forgetDrafts(); lastList.forget() } setMe(u); setGone(false); sayBack() }
  const everyone = pathname === '/team/all' ? '/team/all' : `/team/all${lastList.get()}`
  return (
    <main id="main" className="app app--team">
      <header className="bar">
        <span className="bar__logo"><Logo /></span>
        <nav aria-label="Team">
          <NavLink to="/team" end>Today</NavLink>
          <NavLink to={everyone}>Everyone</NavLink>
          <NavLink to="/team/chats">WhatsApp</NavLink>
          <NavLink to="/team/jobs">Jobs</NavLink>
          <NavLink to="/team/people">Team</NavLink>
        </nav>
        <button className="plain bar__out" onClick={leave}>Sign out</button>
      </header>
      <Routes key={me.id}>
        <Route index element={<Today me={me} />} />
        <Route path="all" element={<Everyone />} />
        <Route path="add" element={<AddBusiness />} />
        <Route path="chats" element={<Chats />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="people" element={<People me={me} onLeave={leave} />} />
        <Route path="b/:id" element={<BusinessPage me={me} />} />
      </Routes>
      {gone && <Again email={me.email} onDone={back} onLeave={leave} />}
    </main>
  )
}

/* Sign in. Someone whose password came from an admin then picks their own. */
function Door({ email: known = '', title = 'eZentix team', children, onDone }) {
  const [email, setEmail] = useState(known)
  const [password, setPassword] = useState('')
  const [fresh, setFresh] = useState(false)
  const { busy, error, run } = useAction()
  if (fresh) return <><h1>Choose your own password</h1><NewPassword first current={password} onDone={onDone} /></>
  return (
    <>
      <h1>{title}</h1>
      {children}
      <form onSubmit={(e) => { e.preventDefault(); run(async () => { const u = await team.signIn(email, password); if (u.mustChange) setFresh(true); else onDone(u) }) }}>
        <Field id="t-email" label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field id="t-pass" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Problem>{error}</Problem>
        <button className="btn btn--big" disabled={busy}>{busy ? 'Checking' : 'Sign in'}</button>
      </form>
    </>
  )
}

/* The sign-in ended while a page was open. The page stays as it is below. */
function Again({ email, onDone, onLeave }) {
  const box = useRef(null)
  useEffect(() => {
    const d = box.current
    d.showModal()
    d.querySelector('#t-pass')?.focus()
    return () => d.close()
  }, [])
  return (
    <dialog className="again" ref={box} aria-label="Sign in again" onCancel={(e) => e.preventDefault()}>
      <div className="door">
        <Door email={email} title="Sign in again" onDone={onDone}><p>You were signed out. What you were writing is still here.</p></Door>
        <button className="plain" onClick={onLeave}>Leave this page</button>
      </div>
    </dialog>
  )
}
