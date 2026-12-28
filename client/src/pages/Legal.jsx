import Seo from '../components/Seo'
import { CONTACT } from '../data/content'
import { LEGAL_DRAFT } from '../seo/site'
import { useLang, useWords } from '../i18n'
import { rupee, SETUP_FEE, SETUP_INCLUDES } from '../site/plans'

/* Drafts, in plain words. Have a lawyer read them, then set LEGAL_DRAFT in
   seo/site.js to false. */

const mail = <a className="link" href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a>
const DOCS = {
  privacy: {
    title: 'Your details, and what we do with them',
    parts: [
      ['What we ask for', 'Your name, phone number, business name, area, and what you need. If you are looking for work, also your experience, languages, last job and the salary you want.'],
      ['Why we ask', 'To call you back, show you a demo, give you a price, do the work you asked for, or find you a job. We send offers only if you ticked the box for them.'],
      ['How it reaches us', 'When you book a demo or ask for a price, we save what you wrote and open an account for you on your phone number. The form also writes a WhatsApp message for you to send. The job form does the same: when you agree and press send, we save your answers. WhatsApp has its own privacy policy.'],
      ['What we write down', 'When we work with you, we keep notes on your business: what we talked about, the work we did, how it is going, the sales figures you share with us, your bills, and our WhatsApp messages with you. If you say yes to offers, we also keep the date you said yes.'],
      ['Who sees it', 'The people at eZentix who work on your request. If you are looking for work, a business that has a job for you, and only if you agreed to it. We do not sell your details.'],
      ['How long we keep it', 'As long as we are working with you, or as long as the law asks us to keep bills and accounts. After that we delete it. If you ask us to delete it sooner, we do, except what the law makes us keep.'],
      ['What you can ask for', <>You can ask us to show you, correct or delete your details, or take back your permission. Write to {mail} or send a WhatsApp to <span className="num">{CONTACT.phoneDisplay}</span>.</>],
      ['If you are not happy', <>Tell us first at {mail}. You can also complain to the Data Protection Board of India.</>],
    ],
  },
  terms: {
    title: 'The rules between you and us',
    parts: [
      ['Who we are', 'EZENTIX LLP, Budbud, West Bengal 713403. When we say “we”, we mean this company.'],
      ['Before we start', 'We tell you the work and the price in writing. Work starts after you say yes. If you want something changed later, we tell you the new price first.'],
      ['Zen OS', <>You pay every month, plus GST. Setup is {rupee(SETUP_FEE)} plus GST for each outlet, and includes {SETUP_INCLUDES}. The plan page shows what each plan covers.</>],
      ['Your data is yours', 'Your sales, menu, customer and staff records belong to you. You can ask for a copy at any time.'],
      ['What you look after', 'Keep your passwords safe, give us correct details, and use the software only for lawful business.'],
      ['What we look after', 'We keep the software running and fix faults as fast as we can. Internet, power and other companies’ services are outside our control.'],
      ['Our words and pictures', 'The eZentix and Zen OS names, logo and software belong to us. Your business name, photos and content belong to you.'],
      ['The law', 'Indian law applies. If we cannot settle something by talking, the courts of West Bengal decide.'],
    ],
  },
  refunds: {
    title: 'Stopping, cancelling and getting money back',
    parts: [
      ['The demo is free', 'You pay nothing to see it, and you don’t have to buy after it. Outside our free areas you pay only our travel, and we tell you the amount first.'],
      ['Stopping Zen OS', 'Tell us before your next month begins and we stop the plan. A month that has already started is not refunded.'],
      ['Setup fee', 'If we have not started setting up, you get all of it back. Once the printer is given or the setup is done, it is not refunded.'],
      ['Software and other work', 'If you cancel before we start, you get your full advance back. If we have started, you pay for the work done so far and get the rest back.'],
      ['If we get it wrong', 'If what we made does not do what we agreed in writing, we fix it free. If we cannot fix it, we return the money for that part.'],
      ['How to ask', <>Send a WhatsApp to <span className="num">{CONTACT.phoneDisplay}</span> or write to {mail}. We reply within 2 working days, and pay an agreed refund within 7 working days to the account you paid from.</>],
    ],
  },
}

export default function Legal({ id }) {
  const d = DOCS[id]
  const tr = useWords()
  const lang = useLang()
  return (
    <>
      <Seo />
      <main id="main">
        <article className="wrap law">
          <h1>{d.title}</h1>
          {lang !== 'en' && <p lang={lang}>{tr('This page is in English only for now. Ask us on WhatsApp and we will explain it to you.')}</p>}
          {LEGAL_DRAFT && <p className="law__draft">Draft. Not final until eZentix has approved it.</p>}
          {d.parts.map(([h, b]) => <section key={h}><h2>{h}</h2><p>{b}</p></section>)}
        </article>
      </main>
    </>
  )
}
