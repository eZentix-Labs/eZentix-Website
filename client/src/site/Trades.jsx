import { useState } from 'react'
import { TRADES } from './copy'
import { Pick } from './Booking'
import { Go, WhatsApp } from './nav'
import { useWords } from '../i18n'

const ROWS = [['people', 'People'], ['process', 'Process'], ['platform', 'Platform'], ['prosper', 'Prosper']]

/* Pick a trade, see the same four pillars in that trade's words. */
export default function Trades() {
  const tr = useWords()
  const [i, setI] = useState(0)
  const t = tr(TRADES)[i]
  return (
    <div className="trades">
      <Pick name="trade" legend={tr('I run a')} options={tr(TRADES).map((x) => x.name)} value={i} onChange={setI} />
      {/* The live part stays in the page and only what is inside it changes; a
          live part that is itself replaced is not read out. */}
      <div aria-live="polite">
        <dl key={t.id}>
          {tr(ROWS).map(([k, name], n) => (
            <div key={k} style={{ '--i': n }}><dt>{name}</dt><dd>{t[k]}</dd></div>
          ))}
        </dl>
      </div>
      <div className="acts">
        <WhatsApp text={tr(`Hello eZentix, I would like to talk about my ${TRADES[i].your.slice(5)}.`)}>{tr(`Talk to us about ${TRADES[i].your}`)}</WhatsApp>
        {t.id === 'restaurant' && <Go to="/zen-os" className="btn btn--quiet">{tr('See Zen OS')}</Go>}
      </div>
    </div>
  )
}
