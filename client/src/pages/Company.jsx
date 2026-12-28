import Seo from '../components/Seo'
import Booking from '../site/Booking'
import { home, KHOAI, WA } from '../site/copy'
import { asset, Go, WhatsApp } from '../site/nav'
import { useWords } from '../i18n'

const CHANGED = [
  ['A table waited while someone worked out who ordered what', 'The floor and the counter see the same table map'],
  ['Cash and UPI were matched by hand at night', 'Every bill says how it was paid, and the day adds up'],
  ['Nobody knew what was low until it ran out', 'Stock, buying and wastage are in one place'],
  ['A dish was finished, but still on the menu', 'One tap marks it sold out for the day'],
]

export function Work() {
  const tr = useWords()
  return (
    <>
      <Seo />
      <main id="main">
        <section className="khoai khoai--top">
          <img src={asset('work/hotel-khoai/restaurant.webp')} srcSet={`${asset('work/hotel-khoai/restaurant-800w.webp')} 800w, ${asset('work/hotel-khoai/restaurant.webp')} 960w`} sizes="(min-width: 900px) 46vw, 100vw" width="960" height="1280" fetchpriority="high" alt={tr('Hotel Khoai at night, its sign lit and string lights over the dining area')} />
          <div className="khoai__text">
            <h1>{tr('Hotel Khoai runs every table from one screen')}</h1>
            <p>{tr('28 tables, 299 dishes and four places to sit: indoor, AC, garden and gazebo. The whole restaurant now runs on Zen OS.')}</p>
          </div>
        </section>
        <section className="band" aria-labelledby="chg">
          <div className="wrap">
            <div className="head"><h2 id="chg">{tr('What was wrong, and how it is now')}</h2></div>
            <ul className="changed">
              {tr(CHANGED).map(([was, is]) => <li key={was}><p className="was"><span>{tr('Before')}</span>{was}</p><p className="is"><span>{tr('Now')}</span>{is}</p></li>)}
            </ul>
          </div>
        </section>
        <section className="band band--deep" aria-labelledby="ask">
          <div className="wrap ask">
            <h2 id="ask">{tr('Don’t trust us. Call them.')}</h2>
            <p className="lead">{tr('Ask Hotel Khoai what changed after Zen OS came in.')}</p>
            <a className="phone num" href={`tel:${KHOAI.tel}`}>{KHOAI.shown}</a>
          </div>
        </section>
        <section className="band" aria-labelledby="you">
          <div className="wrap ask">
            <h2 id="you">{tr('Your business can be the next one here')}</h2>
            <div className="acts"><Go to="/book-a-demo" className="btn">{tr('Book a demo')}</Go><Go to="/zen-os" className="btn btn--quiet">{tr('See Zen OS')}</Go></div>
          </div>
        </section>
      </main>
    </>
  )
}

export function About() {
  const tr = useWords()
  return (
    <>
      <Seo />
      <main id="main">
        <section className="open">
          <div className="wrap">
            <h1>{tr('Big companies get this help. Your shop should too.')}</h1>
          </div>
        </section>
        <section className="band band--soft" aria-labelledby="why">
          <div className="wrap story-two">
            <h2 id="why">{tr('Why we started')}</h2>
            <div>
              <p>{tr('We have more than ten years in this work. Big companies have software for everything, a rule for everything, and people to look after it all.')}</p>
              <p>{tr('Then we looked at the businesses around us. The same hard work, longer hours, and a notebook to run it on.')}</p>
              <p>{tr('So we made eZentix: the same kind of help, at a price a shop can pay, from people who come to your door.')}</p>
            </div>
          </div>
        </section>
        <section className="band" aria-labelledby="run">
          <div className="wrap">
            <div className="head"><h2 id="run">{tr('Two founders. You can talk to both.')}</h2></div>
            <dl className="ways ways--two">
              <div><dt>{tr('One looks after your business')}</dt><dd>{tr('Staff, daily routine, customers, and what you take home at the end of the month.')}</dd></div>
              <div><dt>{tr('One looks after your software')}</dt><dd>{tr('Makes it, changes it when you ask, and keeps it running.')}</dd></div>
            </dl>
          </div>
        </section>
        <section className="band band--deep" aria-labelledby="where">
          <div className="wrap story-two">
            <h2 id="where">{tr('Come and have tea with us')}</h2>
            <div>
              <p>EZENTIX LLP<br />{tr('Budbud, West Bengal')} <span className="num">713403</span></p>
              <p>{tr('We come to you for free in Purba Bardhaman, Paschim Bardhaman, Kolkata and Shantiniketan.')}</p>
              <div className="acts"><WhatsApp text={WA.hello}>{tr('WhatsApp us')}</WhatsApp><a className="btn btn--quiet" href="https://www.google.com/maps/search/?api=1&query=Budbud%2C+West+Bengal+713403" target="_blank" rel="noopener noreferrer">{tr('Find Budbud on the map')}</a></div>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

export function BookDemo() {
  const tr = useWords()
  return (
    <>
      <Seo />
      <main id="main">
        <section className="band band--first">
          <div className="wrap demo">
            <div>
              <h1>{tr('See it working in your own shop')}</h1>
              <p className="lead">{tr('It is free, and you don’t have to buy anything.')}</p>
              <ol className="how">
                {tr(home).demoSteps.map(([t, b], i) => <li key={t}><span className="num" aria-hidden="true">{i + 1}</span><div><h2 className="h3">{t}</h2><p>{b}</p></div></li>)}
              </ol>
            </div>
            <Booking />
          </div>
        </section>
      </main>
    </>
  )
}
