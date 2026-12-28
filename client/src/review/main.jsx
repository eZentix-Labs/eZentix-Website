import { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../styles/site.css'
import '../styles/app.css'
import './review.css'
import { setTransport, team } from '../api/client'
import Booking from '../site/Booking'
import OwnerApp from '../account/OwnerApp'
import TeamApp from '../team/TeamApp'
import { phoneWords } from '../team/words'
import fakeApi, { bringBack, keepAcrossUpdates, onEnquiry } from './fakeApi'

setTransport(fakeApi)

const SIDES = [['ask', 'Owner asks'], ['team', 'Your team'], ['account', 'Owner’s account']]

function Preview() {
  const [side, setSide] = useState('ask')
  const [sent, setSent] = useState('')
  const [turn, setTurn] = useState(0)
  useEffect(() => onEnquiry(setSent), [])
  const go = (s) => { setSide(s); setTurn((t) => t + 1); window.scrollTo(0, 0) }
  return (
    <>
      <div className="pv">
        <div className="pv__pick" role="group" aria-label="Look at">
          {SIDES.map(([s, name]) => <button key={s} aria-pressed={side === s} onClick={() => go(s)}>{name}</button>)}
        </div>
        <p>Preview with made-up people. Nothing is saved or sent.</p>
      </div>
      <MemoryRouter key={turn} initialEntries={[side === 'team' ? '/team' : '/']}>
        {side === 'ask' && (sent ? (
          <main className="app"><section className="door">
            <h1>Saved, and an account is open</h1>
            <p>On the real site WhatsApp opens now, with everything written out.</p>
            <p>See it arrive on your team’s side. Or sign in as this owner with <b className="num">{phoneWords(sent)}</b>.</p>
            <div className="acts"><button className="btn" onClick={() => go('team')}>See it as your team</button><button className="btn btn--quiet" onClick={() => go('account')}>Sign in as the owner</button></div>
            <button className="plain" onClick={() => setSent('')}>Send another</button>
          </section></main>
        ) : (
          /* The site's own form. Its link would open the real WhatsApp. */
          <main className="app pv__ask" onClick={(e) => e.target.closest('a') && e.preventDefault()}>
            <h1>Book a demo</h1>
            <Booking />
          </main>
        ))}
        {side === 'team' && <Routes><Route path="/team/*" element={<TeamApp />} /></Routes>}
        {side === 'account' && <><OwnerApp /><p className="pv__hint">To see a customer of ours, use <b className="num">98300 22334</b>. Someone still waiting for a demo is <b className="num">98300 77889</b>.</p></>}
      </MemoryRouter>
    </>
  )
}

const hot = window.claude?.hot
const boot = (saved) => {
  bringBack(saved)
  if (!team.signedIn()) team.signIn('', '').then(show)
  else show()
}
const show = () => ReactDOM.createRoot(document.getElementById('root')).render(<Preview />)
hot?.snapshot?.(keepAcrossUpdates)
if (hot?.ready) hot.ready(boot)
else boot(hot?.data)
