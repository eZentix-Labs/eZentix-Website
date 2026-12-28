import Seo from '../components/Seo'
import Booking from '../site/Booking'
import Faq from '../site/Faq'
import Film from '../site/Film'
import Month from '../site/Month'
import Tables from '../site/Tables'
import Trades from '../site/Trades'
import { home as copy, VIDEO_URL } from '../site/copy'
import { Go } from '../site/nav'
import { useWords } from '../i18n'

export default function Home() {
  const tr = useWords()
  const home = tr(copy)
  return (
    <>
      <Seo />
      <main id="main">
        <Film />

        <section className="band" aria-labelledby="keep">
          <div className="wrap">
            <div className="head">
              <h2 id="keep">{tr('You sell all month. How much do you take home?')}</h2>
              <p>{tr('Move the lines to match your own month. It takes less than a minute.')}</p>
            </div>
            <Month />
          </div>
        </section>

        <section className="band band--deep" aria-labelledby="yours">
          <div className="wrap">
            <div className="head">
              <h2 id="yours">{tr('What can we do for you?')}</h2>
              <p>{home.helpLine}</p>
            </div>
            <Trades />
          </div>
        </section>

        <section className="ready" aria-labelledby="zen">
          <div className="ready__text">
            <h2 id="zen">{tr('Run a restaurant? Your software is ready.')}</h2>
            <p>{tr('Zen OS takes orders, makes bills and shows your profit. Made for restaurants, cafes, hotels and sweet shops. Hotel Khoai runs 28 tables on it.')}</p>
            <Go to="/zen-os" className="btn">{tr('See Zen OS')}</Go>
          </div>
          <Tables />
        </section>

        <section className="band band--soft" aria-labelledby="who">
          <div className="wrap who">
            <h2 id="who">{tr('You talk to us, not to a call centre')}</h2>
            <div>
              <p>{tr('We have more than ten years in this work. Two founders run the company. One looks after the business side, the other looks after the software.')}</p>
              <p>{tr('Our office is in Budbud, West Bengal, and we are a registered company, EZENTIX LLP.')}</p>
              <p><Go to="/about" className="link">{tr('More about us')}</Go></p>
            </div>
          </div>
        </section>

        <section className="watch" aria-labelledby="film">
          <a href={VIDEO_URL} target="_blank" rel="noopener noreferrer" className="wrap watch__in">
            <h2 id="film">{tr('Watch our video')}</h2>
            <span className="watch__play" aria-hidden="true"><i /><i /><svg viewBox="0 0 12 14"><path d="M1 .8l10.4 6.2L1 13.2z" /></svg></span>
            <span className="watch__where">{tr('Opens on YouTube, no login needed')}</span>
          </a>
        </section>

        <section className="band" id="demo" aria-labelledby="dm">
          <div className="wrap demo">
            <div>
              <h2 id="dm">{tr('See it in your own business')}</h2>
              <ol className="how">
                {home.demoSteps.map(([t, b], i) => <li key={t}><span className="num" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p>{b}</p></div></li>)}
              </ol>
            </div>
            <Booking />
          </div>
        </section>

        <Faq list={home.faq} />
      </main>
    </>
  )
}
