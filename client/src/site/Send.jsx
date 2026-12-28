import { useRef, useState } from 'react'
import { saveEnquiry } from '../api/enquiry'
import { WhatsApp } from './nav'
import { Full, SaveNote, Trap } from './FormParts'
import useSave from './useSave'
import { useWords } from '../i18n'

/* Ten digits, with or without +91 or a leading 0. */
export const tenDigits = (v) => {
  const d = v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(d) ? d : ''
}

/* The last step of every enquiry: a phone number, a choice about offers, and a
   button that saves the enquiry and opens WhatsApp with it written out.
   `askName` adds a name, for a form that has not asked for one. */
export default function Send({ id, text, enquiry, askName, children }) {
  const tr = useWords()
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [offersOk, setOffersOk] = useState(false)
  const [bad, setBad] = useState(false)
  const box = useRef(null)
  const trap = useRef(null)
  const { state, press, again } = useSave(saveEnquiry)
  const send = (e) => {
    if (!tenDigits(phone)) { e.preventDefault(); setBad(true); box.current.focus(); return }
    const form = { ...enquiry, ...(askName ? { name: name.trim() } : {}), phone: tenDigits(phone), offersOk, website: trap.current.value }
    if (!press(form)) e.preventDefault()
  }
  const full = [text, askName && name.trim() && `${tr('Name')}: ${name.trim()}`, tenDigits(phone) && `${tr('Phone')}: ${tenDigits(phone)}`].filter(Boolean).join('\n')
  return (
    <div className="send">
      <Trap box={trap} />
      {askName && <label htmlFor={`${id}-name`}>{tr('Your name, if you like')}<input id={`${id}-name`} autoComplete="name" maxLength="80" value={name} onChange={(e) => setName(e.target.value)} /><Full value={name} max={80} /></label>}
      <label htmlFor={`${id}-phone`}>{tr('Your phone number')}
        <input ref={box} id={`${id}-phone`} type="tel" inputMode="tel" autoComplete="tel" required aria-invalid={bad} aria-describedby={`${id}-phone-help`} value={phone} onChange={(e) => { setPhone(e.target.value); setBad(false) }} />
      </label>
      <p id={`${id}-phone-help`} className={bad ? 'send__bad' : 'small'} role={bad ? 'alert' : undefined}>{bad ? tr('Please write your 10-digit mobile number.') : tr('We open an account for you on this number, so you can follow your work with us.')}</p>
      <label className="agree"><input type="checkbox" checked={offersOk} onChange={() => setOffersOk(!offersOk)} /><span>{tr('Send me offers on WhatsApp too')}</span></label>
      <WhatsApp text={full} className="btn btn--big" onClick={send}>{children}</WhatsApp>
      <SaveNote state={state} again={again} saved={tr('We have it, and we will call you.')} />
      <p className="small">{tr('This opens WhatsApp with everything written out. You press send.')}</p>
    </div>
  )
}
