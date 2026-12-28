import { useState } from 'react'
import Seo from '../components/Seo'
import { Pick } from '../site/Booking'
import { Moment } from '../site/Film'
import { Go, WhatsApp } from '../site/nav'
import Tables from '../site/Tables'
import { useWords } from '../i18n'

/* The result first, then something to try, then how we work. */
function Pillar({ n, name, title, sub, ask, button, children, steps, ways, next }) {
  const tr = useWords()
  return (
    <>
      <Seo />
      <main id="main">
        <section className="lead-in">
          <div className="wrap lead-in__in">
            <div className="lead-in__text">
              <p className="lead-in__name">{tr(name)}</p>
              <h1>{title}</h1>
              <p className="lead">{sub}</p>
              <div className="acts"><WhatsApp text={ask}>{button}</WhatsApp></div>
            </div>
            <Moment n={n} />
          </div>
        </section>
        {children}
        <section className="band" aria-labelledby="then">
          <div className="wrap then">
            <h2 id="then">{tr('What happens after you call')}</h2>
            <ol className="how">
              {tr(steps).map(([t, b], i) => <li key={t}><span className="num" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p>{b}</p></div></li>)}
            </ol>
          </div>
        </section>
        <section className="band band--soft" aria-labelledby="ways">
          <div className="wrap">
            <div className="head"><h2 id="ways">{tr('How much do you want us to do?')}</h2></div>
            <dl className="ways">
              {[['Only advise', ways[0]], ['Do it for you', ways[1]], ['Find you a person', ways[2]]].map(([t, b]) => <div key={t}><dt>{tr(t)}</dt><dd>{tr(b)}</dd></div>)}
            </dl>
            <p className="next">{tr('Next')}: <Go to={next[0]} className="link">{tr(next[1])}</Go></p>
          </div>
        </section>
      </main>
    </>
  )
}

const ROLES = [
  { name: 'Counter staff', a: 'a person for the counter', ask: ['Have you handled cash before?', 'What do you say to an angry customer?'], teach: ['Your goods and your prices', 'Making a bill', 'Closing the cash at night'] },
  { name: 'Cook', a: 'a cook', ask: ['Which dishes can you make alone?', 'How many plates in one evening?'], teach: ['Your recipes and portions', 'Clean kitchen, safe food', 'Using up stock before it spoils'] },
  { name: 'Waiter', a: 'a waiter', ask: ['How do you greet a family of six?', 'What if an order is late?'], teach: ['Your menu', 'Taking an order without mistakes', 'What to offer next'] },
  { name: 'Helper', a: 'a helper', ask: ['How far do you live?', 'Which hours can you work?'], teach: ['The daily checklist', 'Cleaning, the way you want it', 'Where everything is kept'] },
  { name: 'Sales person', a: 'a sales person', ask: ['What have you sold before?', 'How do you follow up?'], teach: ['What you sell and to whom', 'Talking about price', 'Writing down every visit'] },
  { name: 'Manager', a: 'a manager', ask: ['How many people have you led?', 'What do you check first each morning?'], teach: ['Your daily routine', 'Stock, cash and staff timing', 'What to tell you, and when'] },
]

export function People() {
  const tr = useWords()
  const [i, setI] = useState(0)
  const r = tr(ROLES)[i]
  return (
    <Pillar n={1} name="People" title={tr('Good staff, without the running around')}
      sub={tr('Someone left without telling you? We find the next person, talk to them for you, teach them the work and handle their salary.')}
      ask={tr('Hello eZentix, I need staff for my business.')} button={tr('Tell us who you need')}
      steps={[['You tell us who you need', 'The work, the hours and the salary you can pay.'], ['We look and we talk to them', 'You meet only the ones who fit. You say yes or no.'], ['We teach them your work', 'They start knowing what to do. We handle the salary each month.']]}
      ways={['We tell you what to ask, what salary is fair and how to keep good people.', 'We find, interview, train and pay your staff. You meet the ones we pick.', 'We find you a manager who looks after the staff from then on.']}
      next={['/process', 'a daily routine your staff can follow']}>
      <section className="band band--deep" aria-labelledby="role">
        <div className="wrap">
          <div className="head"><h2 id="role">{tr('Who are you looking for?')}</h2></div>
          <div className="trades">
            <Pick name="role" legend={tr('I need a')} options={tr(ROLES).map((x) => x.name)} value={i} onChange={setI} />
            <div aria-live="polite"><div className="role" key={r.name}>
              <div><h3>{tr('We ask them')}</h3><ul className="asks">{r.ask.map((q) => <li key={q}>“{q}”</li>)}</ul></div>
              <div><h3>{tr('We teach them')}</h3><ul className="ticks">{r.teach.map((q, k) => <li key={q} style={{ '--i': k }}>{q}</li>)}</ul></div>
            </div></div>
            <div className="acts"><WhatsApp text={tr('Hello eZentix, I need {who}.', { who: r.a })}>{tr('I need {who}', { who: r.a })}</WhatsApp></div>
          </div>
        </div>
      </section>
    </Pillar>
  )
}

const DAY = [
  { name: 'Opening', items: ['Shutter up, lights and fans on', 'Count the cash in the drawer', 'Clean the counter and the floor', 'Check what stock is low', 'Everyone in, everyone in uniform'] },
  { name: 'During the day', items: ['Every sale has a bill', 'New goods counted before they go in', 'Udhaar written down the same minute', 'Phone answered by the third ring'] },
  { name: 'Closing', items: ['Cash and UPI match the bills', 'Udhaar list sent to you', 'What to buy tomorrow, written down', 'Gas, water and lights off', 'Key handed over, message sent to you'] },
]

export function Process() {
  const tr = useWords()
  const [i, setI] = useState(0)
  const [done, setDone] = useState({})
  const all = DAY.flatMap((d) => d.items)
  const n = all.filter((t) => done[t]).length
  const missing = all.filter((t) => !done[t])
  return (
    <Pillar n={2} name="Process" title={tr('Go out for a day. Nothing goes wrong.')}
      sub={tr('When every rule is in your head, everyone has to call you. We write the rules down simply and teach your whole staff in a day.')}
      ask={tr('Hello eZentix, I want a daily routine for my staff.')} button={tr('Set my routine')}
      steps={[['We spend time at your place', 'We watch how the day runs, from the first customer to the last.'], ['We write it down', 'Short checklists in simple words: opening, cash, stock, cleaning, closing.'], ['We teach everyone in a day', 'Each person knows their part. You check a list, not ten people.']]}
      ways={['We look at your day and tell you which three things to fix first.', 'We write every checklist and train your staff.', 'We find you a manager who makes sure it is followed.']}
      next={['/platform', 'see your profit on your phone']}>
      <section className="band band--deep" aria-labelledby="day">
        <div className="wrap check">
          <div className="split__text">
            <h2 id="day">{tr('Does this happen when you are not there?')}</h2>
            <p>{tr('Tick what your staff do every day without you asking.')}</p>
            <p className="check__n" aria-live="polite"><b className="num">{tr('{n} of {all}', { n, all: all.length })}</b><span>{tr(n === all.length ? 'Very good. Your business can run without you.' : n > 8 ? 'Nearly there. A few gaps to close.' : n > 0 ? 'The rest still depends on you.' : 'Start with opening.')}</span></p>
            <div className="acts"><WhatsApp text={`${tr('Hello eZentix, my staff do {n} of {all} things on your daily list.', { n, all: all.length })}${missing.length ? `\n${tr('Not done yet')}:\n${missing.map((t) => `- ${tr(t)}`).join('\n')}` : ''}`}>{tr('Send us my list')}</WhatsApp></div>
          </div>
          <div className="check__card">
            <Pick name="part" legend={tr('Part of the day')} options={DAY.map((d) => tr(d.name))} value={i} onChange={setI} />
            <ul key={i}>
              {DAY[i].items.map((t, k) => (
                <li key={t} style={{ '--i': k }}><label><input type="checkbox" checked={!!done[t]} onChange={() => setDone((d) => ({ ...d, [t]: !d[t] }))} /><span className="check__box" aria-hidden="true"><svg className="tick" viewBox="0 0 24 24"><path d="M5 12.8l4.6 4.6L19 7.4" pathLength="1" /></svg></span>{tr(t)}</label></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </Pillar>
  )
}

const CAN = ['Make bills', 'Know my stock', 'See who has udhaar', 'See profit every day', 'Take orders online', 'Appointments', 'Staff attendance', 'Send bills on WhatsApp', 'More than one shop']

export function Platform() {
  const tr = useWords()
  const [on, setOn] = useState([0, 3])
  const picked = CAN.filter((_, i) => on.includes(i))
  return (
    <Pillar n={3} name="Platform" title={tr('Know your profit tonight, not at year end')}
      sub={tr('Sales, bills, stock and udhaar in one place, on your phone. We make it the way you already work, in words your staff can read.')}
      ask={tr('Hello eZentix, I want software for my business.')} button={tr('Tell us what you need')}
      steps={[['You show us how you work now', 'Notebook, calculator or old software. Bring whatever you use.'], ['We make it and you try it', 'You use it at your own counter and tell us what to change.'], ['Your staff learn it', 'We sit with them until they can do it without us.']]}
      ways={['We tell you what you need, and what you should not waste money on.', 'We make it, set it up and teach your staff.', 'We find you a person to run it every day.']}
      next={['/prosper', 'more people at your door']}>
      <section className="band band--deep" aria-labelledby="can">
        <div className="wrap">
          <div className="head"><h2 id="can">{tr('What should it do for you?')}</h2><p>{tr('Tick what you need. We will tell you the price before we start.')}</p></div>
          <div className="can">
            {CAN.map((t, i) => <label key={t} className="chip"><input type="checkbox" checked={on.includes(i)} onChange={() => setOn((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))} /><span>{tr(t)}</span></label>)}
          </div>
          <WhatsApp text={`${tr('Hello eZentix, I want software that can')}:\n${picked.map((t) => `- ${tr(t)}`).join('\n') || '- ...'}`}>{picked.length > 1 ? tr('Ask the price for these {n}', { n: picked.length }) : tr(picked.length ? 'Ask the price for this' : 'Talk to us')}</WhatsApp>
        </div>
      </section>
      <section className="band" aria-labelledby="price">
        <div className="wrap price">
          <div className="split__text">
            <h2 id="price">{tr('Your own software, from {price}', { price: <span className="num">₹25,000</span> })}</h2>
            <p>{tr('These come with it, and you don’t pay extra for them.')}</p>
          </div>
          <ul className="ticks ticks--big">
            <li>{tr('A website for your business')}</li>
            <li>{tr('Your business on Google Maps, with photos and timing')}</li>
            <li>{tr('Your own web address')}</li>
            <li>{tr('The safety lock that browsers look for (SSL)')}</li>
          </ul>
        </div>
      </section>
      <section className="ready" aria-labelledby="zenp">
        <div className="ready__text">
          <h2 id="zenp">{tr('Restaurant, cafe or sweet shop?')}</h2>
          <p>{tr('Then you don’t have to wait. Zen OS is ready, from {price} a month plus GST.', { price: <span className="num">₹1,196</span> })}</p>
          <Go to="/zen-os" className="btn">{tr('See Zen OS')}</Go>
        </div>
        <Tables />
      </section>
    </Pillar>
  )
}

const SLOW = [
  { name: 'Morning', say: 'Good morning! Come before 11 today and get 10% off your first bill.' },
  { name: 'Afternoon', say: 'Free this afternoon? Come between 3 and 6 and get something extra with every order.' },
  { name: 'Weekdays', say: 'No Sunday rush! Come any day from Monday to Thursday and pay less.' },
  { name: 'Rainy days', say: 'Raining? Stay home. Order on WhatsApp and we will send it to you.' },
  { name: 'After a festival', say: 'Missed us during the festival? This week only, the same prices again.' },
]

export function Prosper() {
  const tr = useWords()
  const [i, setI] = useState(1)
  return (
    <Pillar n={4} name="Prosper" title={tr('Fill the shop in the slow hours too')}
      sub={tr('People are searching for what you sell, close to you, right now. We make sure they find you, and that old customers come back.')}
      ask={tr('Hello eZentix, I want more customers.')} button={tr('Bring me customers')}
      steps={[['We see when you are slow', 'Which hours, which days, and who already buys from you.'], ['We put you in front of people', 'Reels, photos, Google Maps, and offers on WhatsApp.'], ['We count who came', 'You see what worked, and we stop what did not.']]}
      ways={['We tell you what to post, when, and which offer to try first.', 'We shoot the reels, run your Google page and send the offers.', 'We find you a person who does this for you every day.']}
      next={['/people', 'good staff, found and trained']}>
      <section className="band band--deep" aria-labelledby="slow">
        <div className="wrap">
          <div className="head"><h2 id="slow">{tr('When is your shop empty?')}</h2><p>{tr('Pick a time. This is the kind of message we would send your customers.')}</p></div>
          <div className="slow">
            <Pick name="slow" legend={tr('We are slow in the')} options={SLOW.map((s) => tr(s.name))} value={i} onChange={setI} />
            <div aria-live="polite"><div className="bubble" key={i}><p>{tr(SLOW[i].say)}</p><span>{tr('Your business')}</span></div></div>
          </div>
          <div className="acts"><WhatsApp text={tr('Hello eZentix, my business is slow: {when}. How can I bring more people?', { when: tr(SLOW[i].name).toLowerCase() })}>{tr('Fill my slow hours')}</WhatsApp></div>
        </div>
      </section>
    </Pillar>
  )
}
