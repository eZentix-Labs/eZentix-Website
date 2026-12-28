import { useState } from 'react'
import { rupee } from './plans'
import { useWords } from '../i18n'

const PARTS = [['Chicken', '80 g', 22], ['Noodles', '120 g', 12], ['Oil and sauce', '25 ml', 6], ['Vegetables', '60 g', 5]]
const COST = PARTS.reduce((n, p) => n + p[2], 0)

export default function Dish() {
  const tr = useWords()
  const [price, setPrice] = useState(160)
  const left = price - COST
  return (
    <div className="recipe">
      <p className="recipe__name">{tr('Chicken chowmein, one plate')}</p>
      <div className="recipe__bar" aria-hidden="true">
        {PARTS.map(([n, , c], i) => <i key={n} style={{ flexGrow: c, '--i': i }} />)}
        <i className="is-left" style={{ flexGrow: left }} />
      </div>
      <ul>
        {tr(PARTS).map(([n, q, c], i) => <li key={n}><i style={{ '--i': i }} aria-hidden="true" /><span>{n}</span><span className="num">{q}</span><b className="num">{rupee(c)}</b></li>)}
      </ul>
      <label htmlFor="price">{tr('Selling price')} <b className="num">{rupee(price)}</b></label>
      <input id="price" type="range" min="60" max="240" step="5" value={price} onChange={(e) => setPrice(+e.target.value)} style={{ '--at': `${((price - 60) / 180) * 100}%` }} />
      <p className="recipe__left" aria-live="polite"><span>{tr('Left after ingredients')}</span><b className="num">{rupee(left)}</b></p>
    </div>
  )
}
