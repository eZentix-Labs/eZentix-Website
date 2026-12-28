import { useEffect, useRef, useState } from 'react'
import { useWords } from '../i18n'

const DISHES = [
  { said: 'two chicken chowmin', qty: 2, name: 'Chicken chowmein', near: ['Chicken fried rice', 'Egg chowmein'] },
  { said: 'one paneer butter masla', qty: 1, name: 'Paneer butter masala', near: ['Paneer do pyaza', 'Butter naan'] },
  { said: 'four butter nan', qty: 4, name: 'Butter naan', near: ['Plain naan', 'Butter roti'] },
  { said: 'three lebu cha', qty: 3, name: 'Lebu cha', near: ['Dudh cha', 'Lebu soda'] },
]
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/* Plays the way a waiter uses the app: say it, see it found, see it reach the
   kitchen. Tapping a phrase plays it; nothing listens to the visitor. */
export default function VoiceOrder() {
  const tr = useWords()
  const root = useRef(null)
  const timers = useRef([])
  const started = useRef(false)
  const [now, setNow] = useState(null) // { i, typed, found }
  const [order, setOrder] = useState([])
  const [wait, setWait] = useState(0)

  const dishes = tr(DISHES)
  const play = (i) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    const { said } = dishes[i]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
    const finish = () => {
      setOrder((o) => {
        const rest = o.filter((x) => x.i !== i)
        const had = o.find((x) => x.i === i)
        return [...rest, { i, qty: (had?.qty || 0) + DISHES[i].qty, id: Date.now() }]
      })
    }
    if (calm) { setNow({ i, typed: said.length, found: true }); finish(); return }
    setNow({ i, typed: 0, found: false })
    for (let k = 1; k <= said.length; k++) later(() => setNow({ i, typed: k, found: false }), 250 + k * 42)
    const end = 250 + said.length * 42
    later(() => setNow({ i, typed: said.length, found: true }), end + 260)
    later(finish, end + 900)
  }

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started.current) { started.current = true; play(0) } }, { threshold: 0.55 })
    io.observe(root.current)
    return () => { io.disconnect(); timers.current.forEach(clearTimeout) }
  }, [])

  const has = order.length > 0
  useEffect(() => {
    if (!has) return
    const t = setInterval(() => setWait((w) => w + 1), 1000)
    return () => clearInterval(t)
  }, [has])

  const d = now && dishes[now.i]
  return (
    <div className="voice" ref={root}>
      <div className="voice__say" role="group" aria-label={tr('Play a spoken order')}>
        {dishes.map((x, i) => (
          <button type="button" key={x.name} className="say" aria-pressed={now?.i === i} onClick={() => { started.current = true; play(i) }}>
            {x.qty} {x.name}
          </button>
        ))}
      </div>
      <div className="voice__app">
        <p className="voice__label">{tr('Table 4')}</p>
        <div className={`voice__heard${now && !now.found ? ' is-live' : ''}`}>
          <span className="wave" aria-hidden="true">{[5, 9, 14, 8, 12, 6].map((h, i) => <i key={i} style={{ '--h': h, '--i': i }} />)}</span>
          <span>{d ? d.said.slice(0, now.typed) : tr('Say a dish')}</span>
        </div>
        <ul className="voice__found" aria-live="polite">
          {d && now.found ? [d.name, ...d.near].map((n, k) => (
            <li key={n} className={k ? '' : 'is-hit'}>{n}{k === 0 && <span>× {d.qty}</span>}</li>
          )) : [0, 1, 2].map((k) => <li key={k} className="is-blank" aria-hidden="true" />)}
        </ul>
      </div>
      <div className="slip">
        <p className="slip__top"><span>{tr('Kitchen')}</span><span className="num">{has ? `${tr('Waiting')} ${clock(wait)}` : tr('No orders yet')}</span></p>
        <p className="slip__table">{tr('Table 4')}</p>
        <ul>{order.map((o) => <li key={o.id}><b className="num">{o.qty}</b> {dishes[o.i].name}</li>)}</ul>
      </div>
    </div>
  )
}
