import { useId, useState } from 'react'
import { amountWords } from '../team/words'

const W = 340, H = 132, L = 8, R = 10, T = 22, B = 14
const at = (month) => { const [y, m] = month.split('-').map(Number); return y * 12 + m }

/* One number over time: the line, and a dashed line where it stood when we
   started. Move over it, tap it, or use the arrow keys, to read a month. A
   tapped month stays until they tap somewhere else. */
export default function Trend({ measure, readings, t }) {
  const [pick, setPick] = useState(null)
  const label = useId()
  const { start, unit } = measure
  const points = [start, ...readings]
  const values = points.map((p) => p.value)
  const low = Math.min(...values), high = Math.max(...values)
  const pad = (high - low || Math.abs(high) || 1) * 0.12
  const from = at(start.month), span = at(points.at(-1).month) - from || 1
  const x = (p) => L + ((at(p.month) - from) / span) * (W - L - R)
  const y = (v) => T + (1 - (v - low + pad) / (high - low + pad * 2)) * (H - T - B)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)} ${y(p.value).toFixed(1)}`).join('')
  const last = points.at(-1)
  const shown = pick === null ? null : points[Math.min(pick, points.length - 1)]
  const base = y(start.value)
  const say = (p) => `${t.monthName(p.month)}: ${amountWords(p.value, unit)}`

  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    setPick(points.reduce((best, p, i) => (Math.abs(x(p) - px) < Math.abs(x(points[best]) - px) ? i : best), 0))
  }
  const key = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setPick((n) => Math.max(0, Math.min(points.length - 1, (n ?? points.length - 1) + step)))
  }
  return (
    <figure className="trend">
      <svg viewBox={`0 0 ${W} ${H}`} role="slider" tabIndex="0" aria-labelledby={label} aria-valuemin="0" aria-valuemax={points.length - 1} aria-valuenow={pick ?? points.length - 1} aria-valuetext={say(shown ?? last)}
        onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => e.pointerType === 'mouse' && setPick(null)} onBlur={() => setPick(null)} onKeyDown={key}>
        <title id={label}>{t.measures[measure.key]}</title>
        <line className="trend__floor" x1="0" x2={W} y1={H - B} y2={H - B} />
        <line className="trend__start" x1="0" x2={W} y1={base} y2={base} />
        <path className="trend__line" d={line} />
        {shown && <line className="trend__hair" x1={x(shown)} x2={x(shown)} y1={T - 8} y2={H - B} />}
        <circle className="trend__dot" cx={x(shown ?? last)} cy={y((shown ?? last).value)} r="5" />
      </svg>
      <figcaption className="trend__foot num">
        {shown ? <b>{say(shown)}</b> : <><span>{t.monthName(start.month, 'short')}</span><span className="trend__key"><i />{t.start} {amountWords(start.value, unit)}</span><span>{t.monthName(last.month, 'short')}</span></>}
      </figcaption>
    </figure>
  )
}
