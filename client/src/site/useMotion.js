import { useEffect } from 'react'

/* Below the first screen, headings draw in and their content follows once, the
   first time they are reached. Nothing is hidden before this code runs, so the
   page is complete without it. */
const WHAT = '.zenroad h2, .band h2:not(.ask-one h2), .ready h2, .khoai h2, .watch h2, .head p, .split__text p, .how li, .trades fieldset, .who p, .khoai__text > :not(h2), .ready__text > :not(h2), .kds li, .roster, .recipe, .mini, .voice > *, .book, .khoai:not(.khoai--top) img, .month > *, .ways > div, .check__card, .bubble, .ticks--big li, .changed li, .story-two p, .phone, .faq details, .zenroad p, .lost p'

export default function useMotion(page) {
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const waiting = new Set()
    const io = new IntersectionObserver((seen) => {
      let i = 0
      for (const e of seen) {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue
        e.target.style.setProperty('--wait', `${Math.min(i++, 5) * 70}ms`)
        e.target.dataset.in = 'yes'
        io.unobserve(e.target)
        waiting.delete(e.target)
      }
    }, { rootMargin: '0px 0px -12%' })
    for (const el of document.querySelectorAll(WHAT)) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue
      el.dataset.in = 'no'
      waiting.add(el)
      io.observe(el)
    }
    return () => { io.disconnect(); waiting.forEach((el) => delete el.dataset.in) }
  }, [page])
}
