import { useEffect, useState } from 'react'
import { AREAS } from './copy'
import { CONTACT_DM } from './nav'
import { Full } from './FormParts'
import Send from './Send'
import { DATE_LOCALE, useLang, useWords } from '../i18n'

const TIMES = ['Morning', 'Afternoon', 'Evening']

/* Tomorrow and the five days after it. */
function nextDays(lang, tomorrow) {
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i + 1)
    return { iso: [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'), short: i ? d.toLocaleDateString(DATE_LOCALE[lang], { weekday: 'short' }) : tomorrow, date: d.toLocaleDateString(DATE_LOCALE[lang], { day: 'numeric', month: 'short' }) }
  })
}

/* Builds a WhatsApp message from the visitor's picks. Dates are worked out in
   the browser so the prerendered page never ships a stale one. */
export default function Booking() {
  const tr = useWords()
  const lang = useLang()
  const [days, setDays] = useState([])
  const [f, setF] = useState({ name: '', place: '', area: 0, day: '', time: 1 })
  /* Looked at again every minute and whenever the page is opened again, so a
     page left open overnight does not offer yesterday. */
  useEffect(() => {
    const look = () => setDays((was) => { const now = nextDays(lang, tr('Tomorrow')); return now[0].iso === was[0]?.iso && now[0].short === was[0].short ? was : now })
    look()
    const timer = setInterval(look, 60000)
    document.addEventListener('visibilitychange', look)
    window.addEventListener('pageshow', look)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); window.removeEventListener('pageshow', look) }
  }, [lang]) // eslint-disable-line react-hooks/exhaustive-deps -- tr follows lang
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const area = AREAS[f.area]
  /* A picked day that has passed falls back to tomorrow. */
  const at = Math.max(0, days.findIndex((d) => d.iso === f.day))
  const day = days[at]
  const text = [
    tr('Hello eZentix, I would like to book a demo.'),
    f.name.trim() && `${tr('Name')}: ${f.name.trim()}`,
    f.place.trim() && `${tr('Business')}: ${f.place.trim()}`,
    `${tr('Area')}: ${tr(area.name)}`,
    day && `${tr('Day')}: ${day.short}, ${day.date}, ${tr(TIMES)[f.time].toLowerCase()}`,
  ].filter(Boolean).join('\n')

  return (
    <form className="book" onSubmit={(e) => e.preventDefault()}>
      <div className="book__two">
        <label htmlFor="b-name">{tr('Your name')}<input id="b-name" autoComplete="name" maxLength="80" value={f.name} onChange={(e) => set('name')(e.target.value)} /><Full value={f.name} max={80} /></label>
        <label htmlFor="b-place">{tr('Business name')}<input id="b-place" autoComplete="organization" maxLength="120" value={f.place} onChange={(e) => set('place')(e.target.value)} /><Full value={f.place} max={120} /></label>
      </div>
      <Pick name="area" legend={tr('Where are you?')} options={AREAS.map((a) => tr(a.name))} value={f.area} onChange={set('area')} />
      <Pick name="day" legend={tr('Which day?')} options={days.map((d) => <><span>{d.short}</span><span className="num book__date">{d.date}</span></>)} value={at} onChange={(i) => set('day')(days[i].iso)} />
      <Pick name="time" legend={tr('What time?')} options={tr(TIMES)} value={f.time} onChange={set('time')} />
      <p className="book__note" aria-live="polite">
        {area.free ? tr('We come to you in {area}, free.', { area: tr(area.name) }) : tr('We show it on Google Meet, free. If you want us at your place, you pay only our travel.')}
      </p>
      <Send id="b" text={text} enquiry={{ kind: 'booking', name: f.name.trim(), business: f.place.trim(), area: area.name, demoDate: day?.iso, demoTime: TIMES[f.time], message: '', services: [] }}>{tr('Book on WhatsApp')}</Send>
      <p>{tr('Like Instagram more?')} <a className="link" href={CONTACT_DM} target="_blank" rel="noopener noreferrer">{tr('Message us there')}</a></p>
    </form>
  )
}

export function Pick({ name, legend, options, value, onChange }) {
  return (
    <fieldset className="pick">
      <legend>{legend}</legend>
      <div>
        {options.map((o, i) => (
          <label key={i} className="chip">
            <input type="radio" name={name} checked={value === i} onChange={() => onChange(i)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
