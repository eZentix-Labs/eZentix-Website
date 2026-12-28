import { useState } from 'react'
import { MONTH } from './copy'
import { WhatsApp } from './nav'
import { rupee } from './plans'
import { useWords } from '../i18n'

/* A month's money on one page: what came in, where it went, what is left. The
   figures never leave the page unless the visitor sends them. */
export default function Month() {
  const tr = useWords()
  const [sold, setSold] = useState(300000)
  const [out, setOut] = useState(() => Object.fromEntries(MONTH.map((m) => [m.id, m.start])))
  const lines = tr(MONTH)
  const spent = MONTH.reduce((n, m) => n + out[m.id], 0)
  const left = sold - spent
  const leak = MONTH.filter((m) => m.leak).reduce((n, m) => n + out[m.id], 0)
  const text = [
    tr('Hello eZentix, this is my month.'),
    `${tr('Sales')}: ${rupee(sold)}`,
    ...lines.map((m) => `${m.name}: ${rupee(out[m.id])}`),
    left < 0 ? `${tr('Loss')}: ${rupee(-left)}` : `${tr('Take-home')}: ${rupee(left)}`,
    tr('How can I keep more?'),
  ].join('\n')

  return (
    <div className="month">
      <div className="month__in">
        <Line id="sold" name={tr('Sales in a month')} value={sold} max={1000000} onChange={setSold} />
        {lines.map((m, i) => (
          <Line key={m.id} id={m.id} name={m.name} value={out[m.id]} max={m.leak ? 100000 : m.id === 'goods' ? 800000 : 300000} swatch={i} onChange={(v) => setOut((o) => ({ ...o, [m.id]: v }))} />
        ))}
      </div>
      <div className="month__out">
        <p className="month__say">{left < 0 ? tr('This month is a loss of') : tr('You take home')}</p>
        <p className="month__left num" aria-live="polite">{rupee(Math.abs(left))}</p>
        <div className="month__bar" aria-hidden="true">
          {MONTH.map((m, i) => <i key={m.id} style={{ flexGrow: out[m.id], '--i': i }} />)}
          <i className="is-left" style={{ flexGrow: Math.max(0, left) }} />
        </div>
        <p>{left < 0
          ? tr('You spend more than you sell. Let us sit with you and find out where it goes.')
          : tr('From every {hundred} you sell, {kept} stays with you.', { hundred: <span className="num">₹100</span>, kept: <b className="num">₹{(sold ? (left / sold) * 100 : 0).toFixed(0)}</b> })}</p>
        {leak > 0 && <p className="month__leak">{tr('{leak} goes in spoiled goods and unpaid udhaar. Save only half of it, and {more} stays with you every month.', { leak: <b className="num">{rupee(leak)}</b>, more: <mark className="num">{tr('{sum} more', { sum: rupee(Math.round(leak / 2)) })}</mark> })}</p>}
        <WhatsApp text={text}>{tr('Ask us how to keep more')}</WhatsApp>
        <p className="small">{tr('These start as sample figures. Yours stay on your phone until you send them.')}</p>
      </div>
    </div>
  )
}

function Line({ id, name, value, max, swatch, onChange }) {
  return (
    <div className="month__line">
      <label htmlFor={`m-in-${id}`}><span>{swatch !== undefined && <i style={{ '--i': swatch }} />}{name}</span><b className="num">{rupee(value)}</b></label>
      <input id={`m-in-${id}`} type="range" min="0" max={max} step={max > 200000 ? 5000 : 1000} value={value} aria-valuetext={rupee(value)} style={{ '--at': `${(value / max) * 100}%` }} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}
