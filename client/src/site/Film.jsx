import { useEffect, useRef, useState } from 'react'
import { home as copy, WA } from './copy'
import { Go, WhatsApp } from './nav'
import { useLang, useWords } from '../i18n'

/*
 * One working day, told through the owner's phone. The section is pinned: each
 * bit of scroll moves the day to its next hour, the words change in place and
 * the picture beside them plays the same moment. Scenes run on time, not on
 * scroll distance, so a fast flick still ends on a finished picture.
 * Everything here is HTML, SVG and CSS. The picture repeats what the words say,
 * so screen readers get the words only.
 *
 * On a screen too short to hold the words and the picture together (a phone on
 * its side, a small phone, 200% zoom) nothing is pinned: the words flow like an
 * ordinary page, all of them reachable, and the picture stays beside or above.
 */
const LAST = copy.pillars.length + 1
const HOLD = 0.3 // part of a step that the last scene stays before the page moves on
/* Shorter than this and the story flows. The height is read from an element that
   is 100svh tall, because that does not change when the address bar slides away. */
const SHORT = 610
const isShort = (el) => el.querySelector('.day__svh').offsetHeight <= SHORT
/* The same choice, made while the page is still being read, so nothing jumps. */
const EARLY = `(function(s){var d=s.parentNode;if(d.querySelector('.day__svh').offsetHeight<=${SHORT})d.setAttribute('data-flow','')})(document.currentScript)`

export default function Film() {
  const tr = useWords()
  const home = tr(copy)
  const track = useRef(null)
  const [scene, setScene] = useState(0)
  const [flow, setFlow] = useState(false)

  useEffect(() => {
    const el = track.current
    const stage = el.querySelector('.day__stage')
    const art = el.querySelector('.day__art')
    const says = [...el.querySelectorAll('.say-it')]
    const marks = [...el.querySelectorAll('.day__mark')]
    let raf = 0
    let at = 0
    let inside = false // whether the story fills the screen
    let short = false
    let width = window.innerWidth
    const step = () => (el.offsetHeight - stage.offsetHeight) / (LAST + HOLD)
    const bar = () => parseFloat(getComputedStyle(stage).top) || 0

    const read = () => {
      raf = 0
      if (short) {
        /* The scene whose words have come up past the middle of the space they have. */
        const a = art.getBoundingClientRect()
        const above = a.width > window.innerWidth * 0.7 ? bar() + a.height : 0
        const line = above + (window.innerHeight - above) * 0.6
        at = Math.max(0, says.filter((s) => s.getBoundingClientRect().top < line).length - 1)
      } else {
        const gone = stage.getBoundingClientRect().top - el.getBoundingClientRect().top
        at = Math.max(0, Math.min(LAST, Math.floor(gone / step() + 0.4) || 0))
      }
      const box = el.getBoundingClientRect()
      inside = box.top < 0 && box.bottom > window.innerHeight * 0.5
      setScene(at)
    }
    /* Where the page has to be for a scene to be the one showing. */
    const topOf = (i) => (short ? Math.max(0, says[i].getBoundingClientRect().top - el.getBoundingClientRect().top - (art.offsetWidth > window.innerWidth * 0.7 ? art.offsetHeight : 0)) : i * step() + 12)
    const fit = () => {
      short = isShort(el)
      el.toggleAttribute('data-flow', short)
      setFlow(short)
      marks.forEach((m) => { m.style.top = short ? `${topOf(Number(m.dataset.at))}px` : '' })
    }
    const ask = () => { raf ||= requestAnimationFrame(read) }
    const resize = () => {
      /* Turning the phone changes every height. Stay with the scene that was showing. */
      const turned = window.innerWidth !== width
      const was = at
      width = window.innerWidth
      const stay = turned && at > 0 && inside
      fit()
      if (stay) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - bar() + topOf(was), behavior: 'instant' })
      ask()
    }
    fit()
    read()
    document.fonts?.ready.then(() => { if (track.current) fit() })
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', resize)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', resize) }
  }, [])

  const on = (i) => ({ className: `say-it${scene === i ? ' is-on' : ''}`, inert: flow || scene === i ? undefined : '' })
  return (
    <div className="day" ref={track} style={{ '--steps': LAST + HOLD }} suppressHydrationWarning>
      <span className="day__svh" aria-hidden="true" />
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      <div className="day__stage" data-scene={scene}>
        <div className="day__in">
          <div className="day__words">
            <Clock to={copy.times[scene]} className="day__clock num" />
            <div className="day__stack">
              <div {...on(0)}>
                <h1>{home.title}</h1>
                <p className="lead">{home.sub}</p>
                <div className="acts">
                  <WhatsApp text={WA.hello}>{tr('WhatsApp us')}</WhatsApp>
                  <Go to="/#demo" className="btn btn--quiet">{tr('Book a demo')}</Go>
                </div>
              </div>
              {home.pillars.map((p, i) => (
                <div key={p.id} {...on(i + 1)}>
                  <h2><span>{p.name}</span> {p.lead}</h2>
                  <p className="lead">{p.body}</p>
                  <p><Go to={`/${p.id}`} className="link">{p.more}</Go></p>
                </div>
              ))}
              <div {...on(LAST)}>
                <h2>{home.night.lead}</h2>
                <p className="lead">{home.night.body}</p>
                <div className="acts">
                  <WhatsApp text={WA.hello} className="btn btn--light">{tr('WhatsApp us')}</WhatsApp>
                </div>
              </div>
            </div>
            <nav className="day__nav" aria-label={tr('The four things we do')}>
              {home.pillars.map((p, i) => <Go key={p.id} to={`/#day-${p.id}`} aria-current={scene === i + 1 ? 'step' : undefined}>{p.name}</Go>)}
            </nav>
          </div>
          <div className="day__art" aria-hidden="true"><div className="reel"><Picture time={copy.times[scene]} /></div></div>
        </div>
      </div>
      <span id="services" className="day__mark" data-at={1} style={{ '--at': 1 }} />
      {home.pillars.map((p, i) => <span key={p.id} id={`day-${p.id}`} className="day__mark" data-at={i + 1} style={{ '--at': i + 1 }} />)}
    </div>
  )
}

/* Runs through the minutes to its new time, like a clock being wound. */
function Clock({ to, className }) {
  const tr = useWords()
  const lang = useLang()
  const now = useRef(to)
  const [shown, setShown] = useState(to)
  useEffect(() => {
    const from = now.current
    if (from === to) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { now.current = to; setShown(to); return undefined }
    const t0 = performance.now()
    let raf = requestAnimationFrame(function tick(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / 800))
      now.current = Math.round(from + (to - from) * (1 - (1 - k) ** 3))
      setShown(now.current)
      if (k < 1) raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [to])
  const h = Math.floor(shown / 60)
  const time = `${((h + 11) % 12) + 1}:${String(shown % 60).padStart(2, '0')}`
  if (lang === 'en') return <p className={className}>{time} {h < 12 ? 'am' : 'pm'}</p>
  /* Bangla and Hindi name the part of the day, before the time. */
  const part = h < 12 ? 'Morning' : h < 16 ? 'Afternoon' : h < 20 ? 'Evening' : 'Night'
  return <p className={className}><span className="part">{tr(part)}</span> {time}</p>
}

const Tick = () => <svg className="tick" viewBox="0 0 24 24"><path d="M5 12.8l4.6 4.6L19 7.4" pathLength="1" /></svg>
const Face = ({ kind }) => (
  <svg className={`face face--${kind}`} viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="24" className="face__bg" />
    <path d="M7 48c0-10 7-15.5 17-15.5S41 38 41 48z" className="face__body" />
    <circle cx="24" cy="20.5" r="8.6" className="face__skin" />
    <path d="M14.6 20c-.8-8 4-11.6 9.6-11.6S34 12 33.3 20c-1.6-4-4.6-5.6-9.4-5.6S16.200 16 14.6 20z" className="face__hair" />
  </svg>
)

/* One scene on its own, for the page that tells more about it. The message
   lands first, then the answer to it plays. */
export function Moment({ n }) {
  const [scene, setScene] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setScene(n), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1700)
    return () => clearTimeout(t)
  }, [n])
  return (
    <div className="day__stage moment" data-scene={scene} aria-hidden="true">
      <div className="day__art"><div className="reel"><Picture time={copy.times[scene]} /></div></div>
    </div>
  )
}

function Picture({ time }) {
  const tr = useWords()
  const home = tr(copy)
  const { messages, team, opening, sales, map } = home.film
  return (
    <>
      <div className="ph">
        <div className="ph__glass">
          <Clock to={time} className="ph__time num" />
          <p className="ph__missed">{home.film.missed}</p>
          <p className="ph__calm">{home.film.calm}</p>
          <div className="till">
            <p>{sales.title}</p>
            <b className="num">{sales.total}</b>
            <div className="till__sums">{sales.sums.map(([k, v]) => <p key={k}><span>{k}</span><span className="num">{v}</span></p>)}</div>
            <div className="till__bars">{sales.bars.map((h, i) => <i key={i} style={{ '--h': h, '--i': i }} />)}</div>
            <p className="till__due"><span>{sales.due}</span><span>{sales.act}</span></p>
          </div>
        </div>
      </div>

      {sales.slips.map((s, i) => <p key={s} className={`paper paper--${i} num`}>{s}</p>)}

      <div className="card card--team">
        {team.map(([role, was, is], i) => (
          <div key={role} className={`mate${was ? ' mate--new' : ''}`} style={{ '--i': i }}>
            <span className="mate__face">{was && <Face kind="gone" />}<Face kind={was ? 'new' : `m${i}`} /></span>
            <b>{role}</b>
            <span className="mate__say">{was && <em>{was}</em>}<span>{is}</span></span>
          </div>
        ))}
      </div>

      <div className="card card--list">
        {opening.map((t, i) => <p key={t} style={{ '--i': i }}><span className="box"><Tick /></span>{t}</p>)}
      </div>

      <div className="card card--map">
        <svg viewBox="0 0 440 380" preserveAspectRatio="xMidYMid slice">
          <path className="map__road map__road--big" d="M-20 262H460M262-20V400" />
          <path className="map__road" d="M92-20V400M-20 132H460M368-20V400M92 330H262" />
          <circle className="map__ring" cx="262" cy="196" r="34" /><circle className="map__ring map__ring--2" cx="262" cy="196" r="34" />
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} className={`map__one map__one--${i}`} r="10" />)}
          <path className="map__pin" d="M262 206c-20-24-30-36-30-52a30 30 0 0 1 60 0c0 16-10 28-30 52zm0-41a12 12 0 1 0 0-24 12 12 0 0 0 0 24z" />
        </svg>
        <p className="map__ask"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg><span>{map.ask}</span></p>
        <p className="map__here"><b>{map.name}</b><span>{map.open}</span></p>
      </div>

      {messages.map(([who, text], i) => (
        <div key={who} className={`msg msg--${i + 1}`} style={{ '--i': i }}>
          <div className="msg__in">
            <Face kind={`m${i}`} />
            <p><span>{who}</span>{text}</p>
            <span className="msg__ok"><Tick /></span>
          </div>
        </div>
      ))}
    </>
  )
}
