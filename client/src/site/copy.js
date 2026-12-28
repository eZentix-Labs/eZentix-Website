/*
 * Every line of copy on the public pages, in one file, so the Bangla and Hindi
 * versions can sit beside it (copy.bn.js, copy.hi.js) with the same keys.
 * Text between *stars* is highlighted.
 *
 * Home speaks to every kind of business. Anything about restaurants belongs to
 * Zen OS.
 */
export const VIDEO_URL = 'https://youtu.be/MshS_TzDbDo'
export const KHOAI = { tel: '+919732269939', shown: '+91 97322 69939' }

export const WA = {
  hello: 'Hello eZentix, I run a business and I would like to talk.',
  zen: 'Hello eZentix, I run a restaurant and I would like to know more about Zen OS.',
  runner: 'Hello eZentix, I would like to know more about ezRunner.',
  lost: 'Hello eZentix, I could not find a page on your website.',
}

/* Words our customers use: profit, loss, take-home, udhaar, stock. No business
   school words. */
export const home = {
  title: 'Earn more from your business. Run around less.',
  sub: 'We find your staff, set your daily routine, make your software and bring in customers. We are in Budbud, and we come to you.',
  times: [460, 495, 635, 870, 1090, 1290], // minutes after midnight, one per scene
  pillars: [
    { id: 'people', name: 'People', lead: 'Good staff, found and trained', body: 'We look for people, talk to them for you and teach them your work. We handle their salary too. You just run the business.', more: 'How we find staff' },
    { id: 'process', name: 'Process', lead: 'Work goes on when you are out', body: 'Who opens, who counts the cash, who checks the stock. We write it down simply and teach your whole staff in a day.', more: 'How we set the routine' },
    { id: 'platform', name: 'Platform', lead: 'See your profit on your phone', body: 'Sales, bills, stock and who still has to pay you, in one place. We make it the way you work, from ₹25,000.', more: 'What we can make' },
    { id: 'prosper', name: 'Prosper', lead: 'More people at your door', body: 'We make your reels, put you on Google and send your offers on WhatsApp, so the slow hours fill up too.', more: 'How we bring customers' },
  ],
  night: { lead: 'Count the money. Go home.', body: 'You know what you sold, what you spent and what you take home. And nobody is calling.' },
  /* What the picture shows. The figures are samples. */
  film: {
    missed: '6 missed calls',
    calm: 'All closed. You take home ₹4,200.',
    messages: [
      ['Staff', 'Can’t come today, sorry'],
      ['Helper', 'Where is the key kept?'],
      ['Accounts', 'Who has not paid us?'],
      ['Customer', 'Are you open? No answer'],
    ],
    team: [['Counter', 'Not coming', 'New, trained'], ['Store', '', 'Here'], ['Delivery', '', 'Here']],
    opening: ['Shutter up, lights on', 'Cash counted', 'Stock checked', 'Counter clean'],
    sales: { title: 'Take-home today', total: '₹4,200', sums: [['Sold', '₹18,450'], ['Spent', '₹14,250']], bars: [22, 38, 30, 54, 47, 72, 100], due: '2 have not paid', act: 'Remind them', slips: ['₹640', '₹1,280', '₹2,150'] },
    map: { ask: 'open near me', name: 'Your business', open: 'Open till 9 pm' },
  },
  helpLine: 'We can advise you, do the work for you, or find a person who does it. You choose.',
  faq: [
    ['What does it cost?', 'Zen OS for restaurants starts at ₹1,196 a month plus GST. Your own software starts at ₹25,000. For staff, daily routine and customers, we see your business first and tell you the price before we start.'],
    ['My staff have never used software. Can they do this?', 'Yes. We teach them at your place, with your own work, until they can do it without us.'],
    ['Do I have to take all four things?', 'No. Start with the one that troubles you most.'],
    ['Will you come to my place?', 'Yes. It is free in Purba Bardhaman, Paschim Bardhaman, Kolkata and Shantiniketan. Anywhere else, we show you on Google Meet, or you pay only our travel.'],
    ['Which languages do you speak?', 'Bangla, Hindi and English. Talk to us in the one you like.'],
  ],
  demoSteps: [
    ['You book, we call you', 'Pick a day here, or just send us a WhatsApp.'],
    ['We come to your place', 'We see how the day runs and where money or time is lost.'],
    ['You see it working', 'In your own business, with your own staff.'],
  ],
}

/* What the four pillars mean in different trades. */
export const TRADES = [
  { id: 'shop', name: 'Shop', your: 'your shop', people: 'Counter staff who know your stock', process: 'Opening, billing and closing done the same way every day', platform: 'Stock, bills and udhaar in one place', prosper: 'Offers on WhatsApp to people who have bought before' },
  { id: 'clinic', name: 'Clinic', your: 'your clinic', people: 'A front desk that speaks well to patients', process: 'Cleaning, records and appointments, all on a checklist', platform: 'Appointments and patient records on one screen', prosper: 'Patients nearby can find you on Google' },
  { id: 'trader', name: 'Trader', your: 'your trading business', people: 'Loaders, drivers and sales people you can count on', process: 'Every bag counted when it comes in and when it goes out', platform: 'Stock, orders and who owes you, on your phone', prosper: 'Buyers get a message the day new stock lands' },
  { id: 'workshop', name: 'Workshop', your: 'your workshop', people: 'Mechanics and helpers who are ready to work', process: 'Every job written down, from drop-off to pick-up', platform: 'Jobs, parts and bills together', prosper: 'Reels of your work, and a place on Google Maps' },
  { id: 'restaurant', name: 'Restaurant', your: 'your restaurant', people: 'Cooks and waiters, trained for your kitchen', process: 'Cleaning, food safety and the daily routine on a checklist', platform: 'Zen OS, our own software for restaurants', prosper: 'Guests in the slow hours, not only on Sundays' },
]

/* The owner's month. Sample figures to start from; the visitor moves them. */
export const MONTH = [
  { id: 'goods', name: 'Goods you buy', start: 195000 },
  { id: 'salary', name: 'Staff salary', start: 40000 },
  { id: 'rent', name: 'Rent, light, other bills', start: 30000 },
  { id: 'waste', name: 'Spoiled or missing goods', start: 6000, leak: true },
  { id: 'udhaar', name: 'Udhaar not paid back', start: 12000, leak: true },
]

export const zen = {
  problemsTitle: 'You know these evenings',
  problems: [
    ['My software bill *goes up* in the months we do well', 'Zen OS takes no fee per order. Your busiest month costs the same.'],
    ['I asked for one small change. *They said no*', 'We change Zen OS to suit your place, even on a monthly plan.'],
    ['The waiter took the order. *The kitchen never got it*', 'Orders go from the table to the kitchen the moment they are taken.'],
    ['We are full, but I can’t say *which dish makes money*', 'Zen OS adds up what goes into each dish and shows the profit on it.'],
  ],
  faq: [
    ['Does the bill go up when I sell more?', 'No. There is no fee per order. Every plan covers up to 300 orders a day.'],
    ['What do I pay at the start?', 'Setup is ₹20,000 plus GST, once for each outlet. It includes one printer, and 6 months of support and small changes. After that you pay only your monthly plan.'],
    ['My waiters cannot type. Is that a problem?', 'No. They say the name of the dish and pick it from the list.'],
    ['Can you change it for my place?', 'Yes, even on a monthly plan. Tell us what you do differently and we fit Zen OS to it.'],
    ['How do I see it first?', 'Book a free demo. We come to you, or show it on Google Meet if you are far away.'],
  ],
  steps: [
    { id: 'orders', name: 'Order', lead: 'The kitchen has it at once', body: 'The waiter takes the order at the table. It reaches the kitchen before the waiter does, with nothing to carry and nothing to misread.' },
    { id: 'phone', name: 'Watch', lead: 'Every table on your phone', body: 'See which tables are free, eating or waiting to pay, from the counter, from the market or from home.' },
    { id: 'full', name: 'Grow', lead: 'A full house costs no extra', body: 'No fee per order and no charge for more waiters. When there is a queue outside, the money stays with you.' },
  ],
}

/* ezRunner: always written like this. It has no price yet, so none is shown. */
export const runner = {
  phases: [
    ['A guest is hungry', 'They order from you, on your app.'],
    ['Your kitchen cooks', 'The order is yours from the first minute.'],
    ['The food is on its way', 'Hot, packed and out of the door.'],
    ['It is at the door', 'And they know which restaurant it came from.'],
  ],
  steps: [
    ['You tell us how you deliver', 'Which areas, which hours, and who will ride.'],
    ['We make the app for your place', 'With your name, your menu and your prices.'],
    ['You order first', 'You and your staff try it before any guest does.'],
  ],
  wants: ['Orders late at night', 'Delivery only close to us', 'Cash at the door', 'Payment by UPI', 'My own riders', 'I need riders', 'Offers for old guests', 'More than one branch'],
  faq: [
    ['What does ezRunner cost?', 'It depends on how you deliver. Tell us about your place and we give you the price before we start.'],
    ['Is it only for big restaurants?', 'No. We make it for any restaurant, cafe or sweet shop that wants to deliver.'],
    ['Where is it running?', 'At Hotel Khoai, from 1 January 2027.'],
  ],
}

export const AREAS = [
  { name: 'Purba Bardhaman', free: true },
  { name: 'Paschim Bardhaman', free: true },
  { name: 'Kolkata', free: true },
  { name: 'Shantiniketan', free: true },
  { name: 'Somewhere else', free: false },
]
