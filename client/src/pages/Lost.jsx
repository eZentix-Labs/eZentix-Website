import Seo from '../components/Seo'
import { WA } from '../site/copy'
import { Ride } from '../site/Delivery'
import { Go, WhatsApp } from '../site/nav'
import { useWords } from '../i18n'

export default function Lost() {
  const tr = useWords()
  return (
    <>
      <Seo />
      <main id="main" className="lost">
        <div className="wrap">
          <h1>{tr('Nobody lives at this address')}</h1>
          <p className="lead">{tr('This page has moved, or it was never here. Let us take you somewhere useful.')}</p>
          <div className="acts">
            <Go to="/" className="btn">{tr('Go to the first page')}</Go>
            <WhatsApp text={WA.lost} className="btn btn--quiet">{tr('WhatsApp us')}</WhatsApp>
          </div>
        </div>
        <Ride still />
      </main>
    </>
  )
}
