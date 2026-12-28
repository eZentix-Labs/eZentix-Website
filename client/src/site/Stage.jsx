import { useEffect, useRef, useState } from 'react'
import { asset } from './nav'
import { useWords } from '../i18n'

/*
 * A 3D scene that follows the page. A still picture is in the page from the first paint; the
 * 3D code loads after the text is up and takes its place. It draws only while
 * on screen, and comes to rest when nobody has scrolled, pointed or tapped for a
 * while. With reduced motion it holds still and changes per step. If the phone
 * takes the graphics away, the still picture comes back until they return.
 */
const REST = 20000 // ms without a scroll, tap or pointer before the scene rests
const EASE = 1500 // ms it takes to slow down

const SCENES = {
  restaurant: { load: () => import('../scene/restaurant'), still: 'restaurant.webp', alt: 'A small restaurant seen from above: guests at six tables, two waiters, a cook at the stove and the eZentix peacock on the sign', ask: 'Send an order to the kitchen', again: 'Send another order' },
}

export default function Stage({ story, scene: name }) {
  const tr = useWords()
  const pic = SCENES[name]
  const box = useRef(null)
  const canvas = useRef(null)
  const api = useRef(null)
  const [ready, setReady] = useState(false)
  const [canSend, setCanSend] = useState(true)
  const [sent, setSent] = useState(0)

  useEffect(() => {
    let dead = false
    let raf = 0
    let scene = null
    let seen = true
    let lost = false
    const off = []
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const on = (el, name, fn, opt) => { el.addEventListener(name, fn, opt); off.push(() => el.removeEventListener(name, fn, opt)) }

    const progress = () => {
      const steps = story.current?.querySelectorAll('[data-step]')
      if (!steps?.length) return 0
      const vh = window.innerHeight
      const b = box.current.getBoundingClientRect()
      const wide = b.left > 40 // beside the words, not above them
      const line = wide ? vh * 0.56 : b.bottom + (vh - b.bottom) * 0.4
      const win = vh * (wide ? 0.24 : 0.16)
      let p = 0
      for (let i = 1; i < steps.length; i++) {
        const top = steps[i].getBoundingClientRect().top
        p += Math.min(1, Math.max(0, (line - top + win) / (2 * win)))
      }
      return p * Math.min(1, window.scrollY / (vh * 0.2)) // the first screen is always the good evening
    }

    const start = async () => {
      let mod
      try { mod = await SCENES[name].load() } catch { return }
      if (dead || !canvas.current) return
      try { scene = mod.createScene(canvas.current) } catch { return }
      api.current = scene
      if (import.meta.env.MODE !== 'production') window.__scene = scene
      let sharp = 1 // drops on phones that cannot keep up, so the motion stays smooth
      const size = () => {
        const r = box.current.getBoundingClientRect()
        scene.resize(r.width, r.height, Math.min(window.devicePixelRatio || 1, r.width < 700 ? 1.6 : 1.75) * sharp, window.innerWidth >= 1100)
        if (calm) draw()
      }
      const draw = () => { scene.jump(Math.round(progress())); scene.update(0.6); scene.update(1.2); scene.render() }
      const ro = new ResizeObserver(size)
      ro.observe(box.current)
      off.push(() => ro.disconnect())
      size()
      scene.jump(progress())
      let could = true
      const flag = () => { const c = scene.canSend(); if (c !== could) { could = c; setCanSend(c) } }
      let wake = draw
      on(canvas.current, 'webglcontextlost', (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; setReady(false) })
      on(canvas.current, 'webglcontextrestored', () => { lost = false; size(); wake(); requestAnimationFrame(() => { if (!dead && !lost) setReady(true) }) })
      if (calm) {
        let last = -1
        on(window, 'scroll', () => { const n = Math.round(progress()); if (!lost && n !== last) { last = n; draw(); flag() } }, { passive: true })
        draw()
        setReady(true)
        return
      }
      let then = performance.now()
      let frames = 0
      let spent = 0
      let touched = then
      const loop = (now) => {
        raf = 0
        if (dead || lost || !seen || document.hidden) return
        const idle = now - touched - REST
        if (idle > EASE) return
        const took = now - then
        const dt = Math.min(0.05, took / 1000) * (idle > 0 ? 1 - idle / EASE : 1)
        if (took < 400) { frames += 1; spent += took }
        if (frames === 40) {
          if (spent / frames > 28 && sharp > 0.5) { sharp = Math.max(0.5, sharp - 0.2); size() }
          frames = 0
          spent = 0
        }
        then = now
        scene.setGoal(progress())
        scene.update(dt)
        scene.render()
        flag()
        raf = requestAnimationFrame(loop)
      }
      wake = () => { touched = performance.now(); if (!raf && !dead && !lost) { then = performance.now(); raf = requestAnimationFrame(loop) } }
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake() })
      io.observe(box.current)
      off.push(() => io.disconnect())
      on(document, 'visibilitychange', wake)
      on(window, 'scroll', wake, { passive: true })
      on(window, 'resize', wake)
      on(box.current, 'pointerdown', wake)
      on(box.current, 'click', wake)
      const at = (e) => { const r = box.current.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2] }
      if (window.matchMedia('(hover: hover)').matches) {
        on(window, 'pointermove', (e) => { wake(); const [x, y] = at(e); scene.pointer(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))) }, { passive: true })
        on(box.current, 'pointermove', (e) => { box.current.style.cursor = scene.canSend() && scene.hit(...at(e)) >= 0 ? 'pointer' : '' })
      }
      on(box.current, 'click', (e) => {
        if (!scene.canSend() || e.target.closest('button')) return
        const t = scene.hit(...at(e))
        if (t >= 0) { scene.send(t); setSent((n) => n + 1) }
      })
      wake()
      requestAnimationFrame(() => setReady(true))
    }

    const idle = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      clearTimeout(idle)
      off.forEach((f) => f())
      scene?.dispose()
      api.current = null
    }
  }, [story, name])

  return (
    <div className={`stage${ready ? ' is-ready' : ''}`} ref={box}>
      <img src={asset(pic.still)} alt={tr(pic.alt)} width="1400" height="1180" fetchpriority="high" />
      <canvas ref={canvas} aria-hidden="true" />
      <div className={`stage__ask${ready && canSend ? '' : ' is-off'}`} inert={ready ? undefined : ''}>
        <button type="button" className="btn btn--quiet btn--small" tabIndex={canSend ? 0 : -1} onClick={() => { api.current?.send(sent % api.current.targets); setSent((n) => n + 1) }}>
          {tr(sent ? pic.again : pic.ask)}
        </button>
      </div>
    </div>
  )
}
