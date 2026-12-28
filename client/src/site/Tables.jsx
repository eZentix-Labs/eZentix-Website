import { useEffect, useRef, useState } from 'react'

/*
 * Hotel Khoai's 28 tables on an ordinary evening: free, eating, ready to pay.
 * One table changes at a time, only while they are on screen, and after a while
 * they rest. With reduced motion they are a still picture of a busy evening.
 */
const COUNT = 28
const START = Array.from({ length: COUNT }, (_, i) => [1, 0, 1, 1, 2, 0, 1][(i * 11) % 7])
const CHANGES = 44 // about 15 seconds
const EVERY = 340

export default function Tables() {
  const box = useRef(null)
  const [now, setNow] = useState(START)
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let timer = 0
    let left = CHANGES
    let n = 0
    const change = () => {
      const k = (n * 11 + Math.floor(n / COUNT)) % COUNT
      n += 1
      left -= 1
      setNow((all) => all.map((s, i) => (i === k ? (s + 1) % 3 : s)))
      if (left <= 0) { clearInterval(timer); timer = 0 }
    }
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer)
      timer = 0
      if (e.isIntersecting && left > 0) timer = setInterval(change, EVERY)
    }, { threshold: 0.2 })
    io.observe(box.current)
    return () => { io.disconnect(); clearInterval(timer) }
  }, [])
  return <div className="tables" ref={box} aria-hidden="true">{now.map((s, i) => <i key={i} data-s={s} />)}</div>
}
