import { useEffect, useState } from 'react'
import { rupee } from './plans'
import { useWords } from '../i18n'

const MENU = [['Chicken chowmein', 160], ['Egg fried rice', 130], ['Paneer butter masala', 190], ['Butter naan', 40], ['Lebu cha', 15], ['Rosogolla', 20]]
const START = {
  1: { items: { 0: 2, 4: 2 }, sent: 262 },
  3: { items: { 2: 1, 3: 4 }, sent: 95 },
  6: { items: { 1: 1, 5: 2 }, sent: 0, bill: true },
}
const total = (t) => Object.entries(t?.items || {}).reduce((n, [k, q]) => n + MENU[k][1] * q, 0)
const stateOf = (t) => (!t || !Object.keys(t.items).length ? 'Free' : t.bill ? 'Bill ready' : t.sent != null ? 'Eating' : 'Ordering')

/* A small working model of the counter: tap a table, add dishes, send, bill. */
export default function MiniFloor() {
  const tr = useWords()
  const [tables, setTables] = useState(START)
  const [at, setAt] = useState(2)
  const [taken, setTaken] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTables((all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.sent != null && !v.bill ? { ...v, sent: v.sent + 1 } : v]))), 1000)
    return () => clearInterval(t)
  }, [])
  const cur = tables[at]
  const st = stateOf(cur)
  const put = (v) => setTables((all) => ({ ...all, [at]: v }))
  const addDish = (k) => put({ items: { ...(cur?.items || {}), [k]: (cur?.items[k] || 0) + 1 }, sent: null })
  const act = {
    Free: [null, tr('Tap a dish to start')],
    Ordering: [() => put({ ...cur, sent: 0 }), tr('Send to the kitchen')],
    Eating: [() => put({ ...cur, bill: true }), tr('Make the bill')],
    'Bill ready': [() => { setTaken((n) => n + total(cur)); setTables(({ [at]: _, ...rest }) => rest) }, tr('Mark as paid')],
  }[st]

  return (
    <div className="mini">
      <div className="mini__floor" role="group" aria-label={tr('Tables')}>
        {[1, 2, 3, 4, 5, 6].map((n) => {
          const t = tables[n]
          const s = stateOf(t)
          return (
            <button type="button" key={n} className="seat" data-s={s} aria-pressed={at === n} onClick={() => setAt(n)}>
              <span className="seat__n num">{n}</span>
              <span className="seat__s">{tr(s)}</span>
              <span className="seat__m num">{s === 'Eating' ? tr(t.sent < 60 ? '{n} sec' : '{n} min', { n: t.sent < 60 ? t.sent : Math.floor(t.sent / 60) }) : s === 'Free' ? '' : rupee(total(t))}</span>
            </button>
          )
        })}
      </div>
      <div className="mini__order">
        <p className="mini__head"><b>{tr('Table {n}', { n: at })}</b><span>{tr(st)}</span></p>
        <div className="mini__menu">
          {tr(MENU).map(([n, p], k) => (
            <button type="button" key={n} className="dish" onClick={() => addDish(k)} disabled={st === 'Bill ready'}>
              <span>{n}</span>
              <span className="num">{cur?.items[k] ? `× ${cur.items[k]}` : rupee(p)}</span>
            </button>
          ))}
        </div>
        <div className="mini__foot">
          <p aria-live="polite"><span>{tr('Total')}</span><b className="num">{rupee(total(cur))}</b></p>
          <button type="button" className="btn" disabled={!act[0]} onClick={act[0] || undefined}>{act[1]}</button>
        </div>
      </div>
      <p className="mini__note">{tr('A small working model with sample dishes.')} {taken > 0 ? tr('You have billed {sum}.', { sum: <b className="num">{rupee(taken)}</b> }) : tr('Go on, tap around.')}</p>
    </div>
  )
}
