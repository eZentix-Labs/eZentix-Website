import { useState } from 'react'
import { EVERY_PLAN, MODULES, PLANS, SETUP_FEE, SETUP_INCLUDES, rupee } from './plans'
import { Full } from './FormParts'
import Send from './Send'
import { useWords } from '../i18n'

const EXTRAS = [['I need staff', 'staff'], ['My team needs training', 'training'], ['I want more customers', 'more customers']]

export default function Calculator() {
  const tr = useWords()
  const [on, setOn] = useState(['billing', 'tables', 'menu', 'waiter'])
  const [extra, setExtra] = useState([])
  const [wrong, setWrong] = useState('')
  const flip = (list, set, id) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  const mods = tr(MODULES)
  const picked = mods.filter((m) => on.includes(m.id))
  const level = Math.max(0, ...picked.map((m) => m.plan))
  const plan = tr(PLANS)[level]
  const also = mods.filter((m) => m.plan <= level && !on.includes(m.id))
  const message = [
    tr('Hello eZentix, I would like a Zen OS demo.'),
    picked.length > 0 && `${tr('I need')}: ${picked.map((m) => m.name).join(', ')}`,
    tr('Plan: Zen OS {plan}, {price} a month + GST', { plan: plan.name, price: rupee(plan.monthly) }),
    tr('Setup: {fee} + GST per outlet', { fee: rupee(SETUP_FEE) }),
    extra.length > 0 && `${tr('I also want help with')}: ${extra.map((x) => tr(x)).join(', ')}`,
    wrong.trim() && `${tr('What is going wrong')}: ${wrong.trim()}`,
  ].filter(Boolean).join('\n')

  return (
    <div className="calc">
      <fieldset className="calc__list">
        <legend>{tr('Tick what your restaurant needs')}</legend>
        {mods.map((m) => (
          <label key={m.id} className="need">
            <input type="checkbox" id={`m-${m.id}`} checked={on.includes(m.id)} onChange={() => flip(on, setOn, m.id)} />
            <span className="need__box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.4 3.4L13 4.8" /></svg></span>
            <span><b>{m.name}</b><span>{m.line}</span></span>
          </label>
        ))}
      </fieldset>
      <div className="calc__side">
        <div className="quote" aria-live="polite">
          <p className="quote__plan">{tr('Your plan is {plan}', { plan: <b>{plan.name}</b> })}</p>
          <p className="quote__price">{tr('{price} a month', { price: <span className="num" key={plan.id}>{rupee(plan.monthly)}</span> })}</p>
          <p>{tr('Plus GST. Setup is {fee} once per outlet, with {what}.', { fee: <span className="num">{rupee(SETUP_FEE)}</span>, what: tr(SETUP_INCLUDES) })}</p>
          {also.length > 0 && <p>{tr('Also in this plan')}: {also.map((m) => m.name.replace(/^[A-DF-Z]/, (c) => c.toLowerCase())).join(', ')}.</p>}
        </div>
        <fieldset className="more">
          <legend>{tr('Anything else on your mind?')}</legend>
          <div>
            {EXTRAS.map(([t, v]) => (
              <label key={v} className="chip"><input type="checkbox" checked={extra.includes(v)} onChange={() => flip(extra, setExtra, v)} /><span>{tr(t)}</span></label>
            ))}
          </div>
          <label htmlFor="wrong">{tr('Is something going wrong right now?')}<textarea id="wrong" rows="2" maxLength="1000" value={wrong} onChange={(e) => setWrong(e.target.value)} /><Full value={wrong} max={1000} /></label>
        </fieldset>
        <Send id="q" askName text={message} enquiry={{ kind: 'quote', type: 'Restaurant', message, services: [`Zen OS ${PLANS[level].name}`, ...MODULES.filter((m) => on.includes(m.id)).map((m) => m.name)] }}>{tr('Book a demo with this plan')}</Send>
      </div>
    </div>
  )
}

export function Plans() {
  const tr = useWords()
  return (
    <div className="plans">
      {tr(PLANS).map((p, i) => (
        <article key={p.id}>
          <h3>{p.name}</h3>
          <p className="plans__price">{tr('{price} a month', { price: <span className="num">{rupee(p.monthly)}</span> })}</p>
          <p>{p.line}</p>
          <ul>
            {i > 0 && <li className="is-all">{tr('Everything in {plan}', { plan: tr(PLANS)[i - 1].name })}</li>}
            {tr(MODULES).filter((m) => m.plan === i).map((m) => <li key={m.id}>{m.name}</li>)}
          </ul>
        </article>
      ))}
      <p className="plans__all">{tr('Every plan has {list}. Prices are before GST.', { list: tr(EVERY_PLAN).map((x) => x.replace(/^[UN]/, (c) => c.toLowerCase())).join(', ') })}</p>
    </div>
  )
}
