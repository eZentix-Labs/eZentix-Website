import { useEffect, useRef, useState } from 'react'
import { useWords } from '../i18n'
import { runner } from './copy'

/*
 * One order, from a hungry guest to the door, on one street. The scene moves
 * by phase (0 hungry, 1 cooking, 2 riding, 3 at the door); CSS does the motion.
 * On a phone the street is wider than the screen and the view follows the food.
 */
const STAY = [2600, 2800, 4200]

export function Scooter({ className = '' }) {
  return (
    <g className={`scoot ${className}`}>
      <g className="scoot__body">
        {/* box */}
        <rect x="2" y="24" width="50" height="46" rx="6" className="c-purple" />
        <path d="M2 40h50" className="l-tint" />
        <rect x="10" y="70" width="36" height="5" className="c-ink" />
        {/* seat, floor and front */}
        <path d="M22 78h52c6 0 8 6 8 12l2 12h30l8-46h9l-7 50c-1 6-5 9-11 9H44c-16 0-24-8-26-22z" className="c-lift" />
        <path d="M24 76h48c5 0 5 8 0 8H26c-4 0-6-8-2-8z" className="c-ink" />
        <path d="M118 56l-13-4" className="l-ink" />
        <circle cx="131" cy="66" r="5" className="c-lamp" />
        {/* rider */}
        <path d="M60 76c12-1 26-1 32 3 4 3 4 10 4 23" className="l-leg" />
        <path d="M88 105h15" className="l-shoe" />
        <path d="M50 76c-1-20 2-37 13-41 10-3 18 4 18 14l-2 27z" className="c-shirt" />
        <path d="M70 45c5 9 16 13 34 9" className="l-arm" />
        <circle cx="75" cy="21" r="11" className="c-skin" />
        <path d="M61 22C60 8 68 2 77 3c9 1 13 8 12 15l-12 1c-3 1-4 4-4 9-6 1-11-1-12-6z" className="c-purple" />
      </g>
      {[34, 126].map((x) => (
        <g key={x} transform={`translate(${x} 114)`}><g className="wheel"><circle r="17" className="c-ink" /><circle r="8" className="c-stone" /><path d="M-8 0H8M0-8V8" className="l-spoke" /></g></g>
      ))}
    </g>
  )
}

const Tree = ({ x, s = 1 }) => <g transform={`translate(${x} 360) scale(${s})`}><path d="M0 0v-60" className="l-trunk" /><path d="M0-128c26 0 40 22 38 44-1 20-16 32-38 32s-37-12-38-32c-2-22 12-44 38-44z" className="c-tree" /></g>

function Street({ name, phase }) {
  return (
    <svg viewBox="0 66 1240 374" preserveAspectRatio="xMidYMax meet" className="street" data-phase={phase}>
      <path d="M0 360V262c90-44 190-50 300-16s230 24 330-14 190-34 300 4 230 26 310-14v138z" className="c-hill" />
      <Tree x={440} s={0.8} /><Tree x={520} /><Tree x={668} s={0.7} /><Tree x={800} s={0.95} /><Tree x={1196} s={0.9} />
      <rect y="358" width="1240" height="82" className="c-road" />
      <path d="M0 402h1240" className="l-road" />

      {/* the restaurant */}
      <g>
        <g className="steam"><circle cx="96" cy="112" r="11" /><circle cx="96" cy="112" r="14" /><circle cx="96" cy="112" r="10" /></g>
        <rect x="82" y="112" width="28" height="60" className="c-ink2" />
        <rect x="56" y="150" width="310" height="210" className="c-wall" />
        <rect x="46" y="138" width="330" height="18" rx="4" className="c-ink2" />
        <rect x="76" y="168" width="270" height="48" rx="6" className="c-purple" />
        <text x="211" y="201" textAnchor="middle" className="sign">{name}</text>
        <path d="M66 226h290l14 30H52z" className="c-awn" />
        <path d="M109 226l-6 30h51l2-30zM203 226l-1 30h50l-3-30zM297 226l4 30h50l-9-30z" className="c-lift" />
        <rect x="80" y="272" width="150" height="60" rx="4" className="c-glow kitchen" />
        <g className="cook"><rect x="122" y="300" width="34" height="32" rx="8" className="c-lift" /><circle cx="139" cy="292" r="10" className="c-skin" /><path d="M128 287c-5-12 5-14 11-13 6-2 16 1 11 13z" className="c-lift" /><path d="M160 320h26" className="l-ink" /></g>
        <rect x="262" y="272" width="62" height="88" rx="4" className="c-ink2" />
        <circle cx="313" cy="320" r="3" className="c-wall" />
      </g>

      {/* the home */}
      <g>
        <path d="M892 214l128-84 128 84z" className="c-ink2" />
        <rect x="912" y="212" width="216" height="148" className="c-wall" />
        <rect x="940" y="244" width="66" height="56" rx="4" className="c-glow window" />
        <rect x="1040" y="250" width="58" height="110" rx="4" className="c-ink2" />
        <rect x="1040" y="250" width="58" height="110" rx="4" className="c-glow doorway" />
        <g className="guest"><path d="M1050 360v-46c0-13 8-20 19-20s19 7 19 20v46z" className="c-guest" /><circle cx="1069" cy="280" r="12" className="c-skin" /><path d="M1056 280c-2-14 6-19 13-19s15 5 13 19c-4-6-8-8-13-8s-9 2-13 8z" className="c-ink" /></g>
      </g>

      {/* what the guest asks for */}
      <g className="wish">
        <path d="M806 92h140a16 16 0 0 1 16 16v62a16 16 0 0 1-16 16h-6l18 34-46-34H806a16 16 0 0 1-16-16v-62a16 16 0 0 1 16-16z" className="c-lift" />
        <path d="M826 140h60c0 18-12 28-30 28s-30-10-30-28z" className="c-purple" />
        <path d="M838 130c-4-7 4-9 0-16M856 130c-4-7 4-9 0-16M874 130c-4-7 4-9 0-16" className="l-tint" />
        <path d="M904 128h36M904 144h24" className="l-ink" />
      </g>

      <g className="ride"><g transform="translate(0 240)"><Scooter /></g></g>
      <g className="parcel"><rect x="1008" y="318" width="34" height="42" rx="4" className="c-purple" /><path d="M1016 318c0-12 18-12 18 0" className="l-purple" /></g>
    </svg>
  )
}

export default function Delivery({ name, children }) {
  const tr = useWords()
  const [phase, setPhase] = useState(0)
  const [run, setRun] = useState(0)
  const box = useRef(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let timer = 0
    let at = 0
    const next = () => { if (at < 3) { timer = setTimeout(() => { at += 1; setPhase(at); next() }, STAY[at]) } }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); next() } }, { threshold: 0.4 })
    io.observe(box.current)
    return () => { io.disconnect(); clearTimeout(timer) }
  }, [run])
  const phases = tr(runner.phases)
  return (
    <section className="open open--run">
      <div className="wrap run__top">{children}</div>
      <div className="run__view" data-phase={phase} ref={box} aria-hidden="true"><Street name={name} phase={phase} /></div>
      <div className="wrap run__say">
        <ol>
          {phases.map(([t, b], i) => (
            <li key={t} className={i === phase ? 'is-now' : undefined}><button type="button" aria-current={i === phase ? 'step' : undefined} onClick={() => { setPhase(i) }}>{t}</button><p>{b}</p></li>
          ))}
        </ol>
        <button type="button" className="btn btn--quiet btn--small" onClick={() => { setPhase(0); setRun((n) => n + 1) }}>{tr('Send another order')}</button>
      </div>
    </section>
  )
}

/* A rider crossing the page, for the Zen OS page and the lost page. Starts when
   it is seen, crosses twice, then comes back and parks. */
export function Ride({ still }) {
  const box = useRef(null)
  const [go, setGo] = useState(false)
  useEffect(() => {
    if (still || !window.IntersectionObserver) return undefined
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setGo(true) } })
    io.observe(box.current)
    return () => io.disconnect()
  }, [still])
  return <div ref={box} className={`crossing${go ? ' is-going' : ''}`} aria-hidden="true"><svg viewBox="0 0 150 134"><Scooter /></svg></div>
}
