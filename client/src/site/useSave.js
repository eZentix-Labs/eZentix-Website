import { useRef, useState } from 'react'

const WAITS = [3000, 8000] // before the second and third try, in milliseconds
const DOUBLE_TAP = 1500
const newRef = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`

/*
 * Saves a form while WhatsApp opens, and knows how that went.
 *
 *   const { state, press, again } = useSave(saveEnquiry)
 *
 * state   '', 'saving', 'saved', 'failed', or 'number' when the server will
 *         not take this phone number
 * press   call it with the form when the WhatsApp button is tapped. Returns
 *         false for the second half of a double tap, which should do nothing.
 * again   tries the last form once more
 *
 * The same answers are saved once, however often the button is tapped. Each
 * form carries its own `ref`, so a second try after a lost answer is
 * recognised by the server too.
 */
export default function useSave(save) {
  const [state, setState] = useState('')
  const last = useRef({})

  const run = async (mine) => {
    const show = (s) => { mine.state = s; if (last.current === mine) setState(s) }
    show('saving')
    let r = await save(mine.form)
    for (const wait of WAITS) {
      if (r.ok || (r.status > 0 && r.status < 500)) break
      await new Promise((done) => { setTimeout(done, wait) })
      r = await save(mine.form)
    }
    show(r.ok ? 'saved' : [400, 409].includes(r.status) ? 'number' : 'failed')
  }

  const press = (form) => {
    const was = last.current
    const same = JSON.stringify(form) === was.same
    const now = Date.now()
    if (same && now - was.at < DOUBLE_TAP) return false
    if (same) {
      was.at = now
      if (was.state === 'failed') run(was)
      return true
    }
    last.current = { same: JSON.stringify(form), at: now, form: { ...form, ref: newRef() } }
    run(last.current)
    return true
  }

  return { state, press, again: () => { if (last.current.state === 'failed') run(last.current) } }
}
