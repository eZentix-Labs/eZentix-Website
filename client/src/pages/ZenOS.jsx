import { useRef } from 'react'
import Seo from '../components/Seo'
import Calculator, { Plans } from '../site/Calculator'
import Dish from '../site/Dish'
import Faq from '../site/Faq'
import MiniFloor from '../site/MiniFloor'
import { Ride } from '../site/Delivery'
import Stage from '../site/Stage'
import VoiceOrder from '../site/VoiceOrder'
import { KHOAI, WA, zen as copy } from '../site/copy'
import { asset, Go, Marked, WhatsApp } from '../site/nav'
import { useWords } from '../i18n'

const TICKETS = [['Table 6', '2 Butter naan, 1 Dal tadka', 3], ['Table 2', '1 Egg fried rice', 7], ['Table 9', '2 Chicken chowmein, 3 Lebu cha', 14]]
const WEEK = [['Mon', 'Morning', 1], ['Tue', 'Morning', 1], ['Wed', 'Off', 0], ['Thu', 'Evening', 1], ['Fri', 'Evening', 1], ['Sat', 'Full day', 2], ['Sun', 'Full day', 2]]

export default function ZenOS() {
  const tr = useWords()
  const zen = tr(copy)
  const story = useRef(null)
  return (
    <>
      <Seo />
      <main id="main" className="zen">
        <div className="story" ref={story}>
          <section className="hero" data-step>
            <h1>{tr('Restaurant software with no fee per order')}</h1>
            <p className="lead">{tr('Zen OS is built for people who have never used software, and changed to suit your place.')}</p>
            <div className="acts">
              <Go to="/zen-os#plan" className="btn">{tr('Find my plan')}</Go>
              <WhatsApp text={WA.zen} className="btn btn--quiet">{tr('WhatsApp us')}</WhatsApp>
            </div>
          </section>
          <Stage story={story} scene="restaurant" />
          <div className="steps">
            <section className="step step--days" data-step aria-labelledby="eve">
              <h2 id="eve">{zen.problemsTitle}</h2>
              <ul className="days">
                {zen.problems.map(([q, a]) => (
                  <li key={q}><p className="says">“<Marked text={q} />”</p><p>{a}</p></li>
                ))}
              </ul>
            </section>
            {zen.steps.map((p) => (
              <section className="step" data-step key={p.id} id={p.id}>
                <h2><span>{p.name}</span> {p.lead}</h2>
                <p>{p.body}</p>
              </section>
            ))}
          </div>
        </div>

        <section className="band band--deep" aria-labelledby="say">
          <div className="wrap">
            <div className="head">
              <h2 id="say">{tr('The waiter says it. The kitchen has it.')}</h2>
              <p>{tr('No scrolling through a long menu, and no spelling. Tap an order to see it move.')}</p>
            </div>
            <VoiceOrder />
          </div>
        </section>

        <section className="band" aria-labelledby="try">
          <div className="wrap tryit">
            <div className="split__text">
              <h2 id="try">{tr('Run a few tables yourself')}</h2>
              <p>{tr('Tap a table, add dishes, send them to the kitchen and make the bill. It is as simple as it looks.')}</p>
            </div>
            <MiniFloor />
          </div>
        </section>

        <section className="band band--soft">
          <div className="wrap split">
            <div className="split__text">
              <h2>{tr('The kitchen sees who has waited longest')}</h2>
              <p>{tr('Every order comes up on the kitchen display the moment it is taken, with the time it has been waiting. The oldest one stands out, so nobody has to shout for it.')}</p>
            </div>
            <ul className="kds">
              {[...tr(TICKETS)].reverse().map(([t, what, m], i) => (
                <li key={t} className={i ? '' : 'is-late'}>
                  <p><b>{t}</b><span className="num">{tr('{n} min', { n: m })}</span></p>
                  <p>{what}</p>
                  <i aria-hidden="true"><i style={{ width: `${(m / 15) * 100}%` }} /></i>
                  {i === 0 && <p className="kds__say">{tr('Cook this one next')}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band">
          <div className="wrap split split--flip">
            <Dish />
            <div className="split__text">
              <h2>{tr('Know what every plate earns')}</h2>
              <p>{tr('Each dish is broken into its ingredients, their weights and what you paid for them. Stock, wastage and profit then work themselves out. Move the price and see.')}</p>
            </div>
          </div>
        </section>

        <section className="band band--deep">
          <div className="wrap staff">
            <div className="split__text">
              <h2>{tr('One page for each person on your team')}</h2>
              <p>{tr('Shifts, attendance, ratings, leave, salary and history, together. On the floor, the waiter app shows who is online, offline or in the building, and suggests what to ask the guest.')}</p>
            </div>
            <div className="roster">
              <p className="roster__who"><b>{tr('Raju')}</b><span>{tr('Waiter, on shift now')}</span></p>
              <ol>{tr(WEEK).map(([d, s, n]) => <li key={d} data-n={n}><b>{d}</b><span>{s}</span></li>)}</ol>
              <dl>
                <div><dt>{tr('Attendance')}</dt><dd className="num">{tr('24 of 26 days')}</dd></div>
                <div><dt>{tr('Leave left')}</dt><dd className="num">{tr('2 days')}</dd></div>
                <div><dt>{tr('Salary')}</dt><dd>{tr('Paid for this month')}</dd></div>
              </dl>
              <p className="roster__ask">“{tr('Would you like that boneless, or with bone?')}”<span>{tr('What the app reminds Raju to ask')}</span></p>
            </div>
          </div>
        </section>

        <section className="khoai" id="khoai" aria-labelledby="kh">
          <img src={asset('work/hotel-khoai/restaurant.webp')} srcSet={`${asset('work/hotel-khoai/restaurant-800w.webp')} 800w, ${asset('work/hotel-khoai/restaurant.webp')} 960w`} sizes="(min-width: 900px) 46vw, 100vw" width="960" height="1280" loading="lazy" alt={tr('Hotel Khoai at night, its sign lit and string lights over the dining area')} />
          <div className="khoai__text">
            <h2 id="kh">{tr('Don’t trust us. Call Hotel Khoai.')}</h2>
            <p>{tr('They run 28 tables across four seating areas, with 299 dishes on the menu. All of it is on Zen OS. Ask them what changed.')}</p>
            <a className="phone num" href={`tel:${KHOAI.tel}`}>{KHOAI.shown}</a>
          </div>
        </section>

        <section className="zenroad" aria-labelledby="ezr">
          <div className="wrap zenroad__in">
            <h2 id="ezr">{tr('Guests at home can order too')}</h2>
            <div>
              <p>{tr('ezRunner is our food delivery app. We make it for your restaurant, so your guests order from you and your food reaches their door.')}</p>
              <p><Go to="/ezrunner" className="btn">{tr('See ezRunner')}</Go></p>
            </div>
          </div>
          <Ride />
        </section>

        <section className="band" id="plan" aria-labelledby="pl">
          <div className="wrap">
            <div className="head">
              <h2 id="pl">{tr('Tick what you need, see what it costs')}</h2>
              <p>{tr('The bill stays the same however busy you get.')}</p>
            </div>
            <Calculator />
            <Plans />
          </div>
        </section>

        <Faq list={zen.faq} />

        <section className="band band--deep last">
          <div className="wrap">
            <h2>{tr('Not a restaurant?')}</h2>
            <p>{tr('eZentix works with shops, clinics, traders and workshops too, and builds software for them from {price}.', { price: <span className="num">₹25,000</span> })}</p>
            <div className="acts">
              <Go to="/" className="btn">{tr('See what we do')}</Go>
              <Go to="/#demo" className="btn btn--quiet">{tr('Book a demo')}</Go>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
