import { useState } from 'react'
import Seo from '../components/Seo'
import Delivery from '../site/Delivery'
import Faq from '../site/Faq'
import { Full } from '../site/FormParts'
import { runner as copy, WA } from '../site/copy'
import { asset, Go, WhatsApp } from '../site/nav'
import { useWords } from '../i18n'

/* The sign in the picture has room for 18 letters. A longer name is cut at a
   word there; the message carries all of it. */
function forSign(name) {
  if (name.length <= 18) return name
  const cut = name.slice(0, 18)
  const word = cut.lastIndexOf(' ')
  /* Without a space, do not leave half a Bangla or Hindi letter behind. */
  return `${word > 5 ? cut.slice(0, word) : cut.slice(0, 17).replace(/[\u09cd\u094d\u200c\u200d]*[\p{L}\p{N}][\p{M}\u200c\u200d]*$/u, '')}…`
}

export default function Runner() {
  const tr = useWords()
  const runner = tr(copy)
  const [name, setName] = useState('')
  const [on, setOn] = useState([])
  const place = name.trim()
  const ask = [
    tr(WA.runner),
    place && `${tr('Restaurant')}: ${place}`,
    on.length > 0 && `${tr('I need')}: ${on.map((i) => runner.wants[i]).join(', ')}`,
  ].filter(Boolean).join('\n')
  return (
    <>
      <Seo />
      <main id="main">
        <Delivery name={forSign(place) || tr('Your restaurant')}>
          <div>
            <h1>{tr('Your own food delivery app')}</h1>
          </div>
          <div className="run__try">
            <p className="lead">{tr('ezRunner takes food from your kitchen to your guest’s door, in your restaurant’s name.')}</p>
            <label htmlFor="r-name">{tr('Write your restaurant’s name and see')}<input id="r-name" maxLength="120" autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)} /><Full value={name} max={120} /></label>
          </div>
        </Delivery>

        <section className="band" aria-labelledby="make">
          <div className="wrap then">
            <h2 id="make">{tr('We make it for your place')}</h2>
            <ol className="how">
              {runner.steps.map(([t, b], i) => <li key={t}><span className="num" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p>{b}</p></div></li>)}
            </ol>
          </div>
        </section>

        <section className="band band--deep" aria-labelledby="want">
          <div className="wrap">
            <div className="head"><h2 id="want">{tr('How do you want to deliver?')}</h2><p>{tr('Tick what matters to you. We tell you what is ready and what we will make for you.')}</p></div>
            <div className="can">
              {runner.wants.map((t, i) => <label key={t} className="chip"><input type="checkbox" checked={on.includes(i)} onChange={() => setOn((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))} /><span>{t}</span></label>)}
            </div>
            <WhatsApp text={ask}>{tr('Ask about ezRunner')}</WhatsApp>
          </div>
        </section>

        <section className="khoai" aria-labelledby="first">
          <img src={asset('work/hotel-khoai/restaurant.webp')} srcSet={`${asset('work/hotel-khoai/restaurant-800w.webp')} 800w, ${asset('work/hotel-khoai/restaurant.webp')} 960w`} sizes="(min-width: 900px) 46vw, 100vw" width="960" height="1280" loading="lazy" alt={tr('Hotel Khoai at night, its sign lit and string lights over the dining area')} />
          <div className="khoai__text">
            <h2 id="first">{tr('First on the road: Hotel Khoai')}</h2>
            <p>{tr('Hotel Khoai is the first to run on ezRunner, from 1 January 2027. Inside, the restaurant runs on Zen OS.')}</p>
            <Go to="/our-work" className="btn">{tr('See their story')}</Go>
          </div>
        </section>

        <Faq list={copy.faq} />

        <section className="band band--deep last">
          <div className="wrap">
            <h2>{tr('Zen OS inside. ezRunner outside.')}</h2>
            <p>{tr('Zen OS looks after your tables, kitchen and bills. ezRunner looks after the guests who stay at home.')}</p>
            <div className="acts">
              <Go to="/zen-os" className="btn">{tr('See Zen OS')}</Go>
              <Go to="/book-a-demo" className="btn btn--quiet">{tr('Book a demo')}</Go>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
