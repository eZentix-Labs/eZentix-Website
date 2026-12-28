import { addDays, dayOf, monthWords, timeWords } from '../team/words'

/*
 * Every word on the owner's page, in English, Bangla and Hindi. What our team
 * types (work, notes, bills) is shown as typed. Digits stay 0 to 9 in all
 * three, as on bills and phones.
 */
export const LANGS = [['en', 'English'], ['bn', 'বাংলা'], ['hi', 'हिन्दी']]
const LOCALE = { en: 'en-IN', bn: 'bn-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn' }

const en = {
  signTitle: 'See your account', codeTitle: 'Enter the code',
  signHelp: 'Use the phone number you gave us. There is no password to remember.', phone: 'Phone number', sendCode: 'Send me a code', wait: 'One moment',
  codeHelp: (p) => `If ${p} has written to us before, a 6 digit code is on its way to its WhatsApp.`, code: 'Code', open: 'Open my account', otherNumber: 'Use another number',
  newHere: 'New here?', sendWhatsApp: 'Send us a WhatsApp', opening: 'Opening your account', signAgain: 'Please sign in again', signIn: 'Sign in', notOpen: 'We could not open your account', tryAgain: 'Try again',
  write: 'Write to us', call: 'Call us', asked: 'What you asked about', soFar: 'So far', offers: 'Send me offers on WhatsApp', signedInAs: 'Signed in as', signOut: 'Sign out', language: 'Language',
  today: 'today', tomorrow: 'tomorrow', yesterday: 'yesterday', Morning: 'morning', Afternoon: 'afternoon', Evening: 'evening',
  withUs: (d, n) => `With us since ${d}${n ? `. ${n}` : ''}.`, years: (n) => `${n} ${n === 1 ? 'year' : 'years'}`, months: (n) => `${n} ${n === 1 ? 'month' : 'months'}`, and: 'and',
  demoFixed: (d) => `Your demo is fixed: ${d}.`, demoAsked: (d) => `You asked for a demo: ${d}. We will call you to fix the time.`, gotIt: 'We have your message and will call you.',
  demoOver: (d) => `Your demo was fixed for ${d}. For another day, or to know more, write to us.`, demoMissed: (d) => `You asked for a demo on ${d}, and that day has passed. Write to us to pick another.`, demoOff: 'Your demo was cancelled. Write to us to pick a new day.', quoteHere: 'We have sent you a quote. You can see it below.', anyTime: 'This is your page with us. Write or call any time.',
  hello: 'Hello eZentix, I run a business and I would like to talk.', helloFrom: (n) => `Hello eZentix, this is ${n}.`,
  again: 'Send again', againIn: (n) => `Send again in ${n} seconds`,
  problems: {
    noNet: 'No internet, or our server is not answering. Please try again.', oops: 'Something went wrong. Please try again.', badPhone: 'Please check the phone number. It should have 10 digits.', closed: 'Sign in is not open yet. Please send us a WhatsApp instead.',
    justSent: 'A code was asked for a moment ago. Use that one, or wait a minute for another.', codesToday: 'Too many codes for this number today. Please send us a WhatsApp instead.', codesHour: 'Too many codes asked for. Try again in an hour.',
    badCode: 'That code is wrong or too old. Check it, or ask for a new one.', tries: 'Too many tries. Wait 15 minutes and try again.', tooMany: 'That is a lot at once. Please call us, or try again in an hour.',
    changed: 'We corrected this a moment ago. Please look at it again.', signedBack: 'You are signed in again. Please press the button once more.', nothing: 'There is nothing here for this number yet. Please write to us.',
  },
  measures: { takehome: 'Take-home', sales: 'Sales', costs: 'Costs', udhaar: 'Udhaar to collect', bill: 'Average bill', orders: 'Orders a day', customers: 'New customers', waste: 'Food thrown away', left: 'Staff who left', calls: 'Calls from Google', reviews: 'Google reviews' },
  sources: { owner: 'You told us', zenos: 'From Zen OS', google: 'From Google', us: 'We counted' },
  /* `l`: we began to follow this number later than we began together. */
  inMonth: (m) => `in ${m}`, more: (v, s, m, l) => `${v} more than when we ${l ? 'first counted' : 'started'}. It was ${s} in ${m}.`, less: (v, s, m, l) => `${v} less than when we ${l ? 'first counted' : 'started'}. It was ${s} in ${m}.`, same: (s, m, l) => `The same as when we ${l ? 'first counted' : 'started'} in ${m}: ${s}.`,
  up: (s, m, l) => `Up from ${s} in ${m}, when we ${l ? 'first counted' : 'started'}.`, down: (s, m, l) => `Down from ${s} in ${m}, when we ${l ? 'first counted' : 'started'}.`,
  numbers: 'Then and now', period: 'Show', p6: '6 months', p12: '1 year', pAll: 'Till today', then: 'When we started', thenLater: 'First count', now: 'Now', start: 'Start', everyMonth: 'See every month', month: 'Month',
  noNumbers: 'Your first numbers will show here after a full month together.', noReading: 'First month is still running.', noNumbersLate: 'No numbers here yet. Tell us which ones you want us to follow.', noReadingLate: 'No month written down yet.', noneThen: 'Nothing written down for this time.',
  agreeAsk: (v, m) => `We wrote ${v} for ${m}, before we started. Is that right?`, agreeAskLater: (v, m) => `We wrote ${v} for ${m}, the first month we counted. Is that right?`, agreeWhy: 'Once you say yes, nobody can change it, not even us.', yes: 'Yes, that is right', noTell: 'No, tell us', noText: (n, v) => `My starting number for ${n} is not ${v}. It was: `,
  services: 'What you have with us', states: { waiting: 'Starting soon', running: 'Running', paused: 'Paused', done: 'Finished' }, since: (d) => `since ${d}`,
  work: 'Work we have done', doneCount: (n) => `${n} ${n === 1 ? 'job' : 'jobs'} finished`, doing: 'Doing now', next: 'Next', finished: 'Finished', see: 'Open it', all: 'Show all', noWork: 'Nothing finished yet. It will show here.',
  journey: 'Your journey', firstWrote: 'You first wrote to us', firstMet: 'We first spoke', joined: 'You became our customer', firstService: (n) => `${n} started`, sixMonths: '6 months together', yearsIn: (n) => `${n} ${n === 1 ? 'year' : 'years'} together`, ahead: 'Coming up', everything: 'Everything, day by day',
  bills: 'Bills and quotes', bill: 'Bill', quote: 'Quote', billStates: { sent: 'To pay', agreed: 'Agreed', paid: 'Paid' }, quoteSent: 'Waiting for your yes', quoteYes: 'Yes, go ahead', agreedDue: (d) => `Agreed. ${d}`, due: (d) => `Pay by ${d}`, late: (d) => `Was due ${d}`, paidOn: (d) => `Paid ${d}`,
  need: 'Need something?', needHelp: 'A change, a new service or a problem. We will call you.', needLabel: 'Write it in your own words', send: 'Send', sent: 'We have it and will call you.',
  kinds: { booking: 'You asked for a demo', quote: 'You asked for a price', question: 'You wrote to us', request: 'You asked us for something' }, forDay: (d) => `For ${d}`,
  changes: {
    demo_fixed: (d) => `Demo fixed: ${d.when}`, demo_asked: (d) => `Demo asked for: ${d.when}`, demo_cancelled: () => 'Demo cancelled', customer: () => 'You became our customer', quote_agreed: (d) => `You said yes to the quote: ${d.title}`,
    service_waiting: (d) => `${d.name}: starting soon`, service_running: (d) => `${d.name} started`, service_paused: (d) => `${d.name} paused`, service_done: (d) => `${d.name} finished`,
    work_done: (d) => `Finished: ${d.title}`, start_agreed: (d) => `You agreed with your starting number: ${d.measure}`, measure_removed: (d) => `We stopped following: ${d.measure}`,
  },
}

const bn = {
  signTitle: 'আপনার অ্যাকাউন্ট দেখুন', codeTitle: 'কোডটা লিখুন',
  signHelp: 'যে ফোন নম্বর আমাদের দিয়েছিলেন, সেটাই লিখুন। কোনও পাসওয়ার্ড মনে রাখতে হবে না।', phone: 'ফোন নম্বর', sendCode: 'কোড পাঠান', wait: 'একটু দাঁড়ান',
  codeHelp: (p) => `${p} থেকে আগে আমাদের লিখে থাকলে, ওই নম্বরের WhatsApp-এ 6 সংখ্যার একটা কোড যাচ্ছে।`, code: 'কোড', open: 'অ্যাকাউন্ট খুলুন', otherNumber: 'অন্য নম্বর দিন',
  newHere: 'এখানে নতুন?', sendWhatsApp: 'WhatsApp-এ লিখুন', opening: 'আপনার অ্যাকাউন্ট খুলছে', signAgain: 'আবার সাইন ইন করুন', signIn: 'সাইন ইন', notOpen: 'আপনার অ্যাকাউন্ট খোলা গেল না', tryAgain: 'আবার চেষ্টা করুন',
  write: 'আমাদের লিখুন', call: 'ফোন করুন', asked: 'আপনি যা জানতে চেয়েছেন', soFar: 'এ পর্যন্ত', offers: 'WhatsApp-এ অফার পাঠান', signedInAs: 'সাইন ইন করা নম্বর', signOut: 'সাইন আউট', language: 'ভাষা',
  today: 'আজ', tomorrow: 'আগামীকাল', yesterday: 'গতকাল', Morning: 'সকালে', Afternoon: 'দুপুরে', Evening: 'সন্ধ্যায়',
  withUs: (d, n) => `${d} থেকে আমাদের সঙ্গে আছেন।${n ? ` ${n} হল।` : ''}`, years: (n) => `${n} বছর`, months: (n) => `${n} মাস`, and: '',
  demoFixed: (d) => `আপনার ডেমো ঠিক হয়েছে: ${d}।`, demoAsked: (d) => `আপনি ডেমো চেয়েছেন: ${d}। সময় ঠিক করতে আমরা ফোন করব।`, gotIt: 'আপনার মেসেজ পেয়েছি, আমরা ফোন করব।',
  demoOver: (d) => `আপনার ডেমো ঠিক ছিল: ${d}। অন্য দিন চাইলে বা আরও জানতে চাইলে আমাদের লিখুন।`, demoMissed: (d) => `আপনি ডেমো চেয়েছিলেন: ${d}। সেই দিন পেরিয়ে গেছে। নতুন দিন ঠিক করতে আমাদের লিখুন।`, demoOff: 'আপনার ডেমো বাতিল হয়েছে। নতুন দিন ঠিক করতে আমাদের লিখুন।', quoteHere: 'আমরা আপনাকে দামের হিসেব পাঠিয়েছি। নিচে দেখুন।', anyTime: 'এটা আমাদের কাছে আপনার নিজের পাতা। যখন খুশি লিখুন বা ফোন করুন।',
  hello: 'নমস্কার eZentix, আমার একটা ব্যবসা আছে। আপনাদের সঙ্গে কথা বলতে চাই।', helloFrom: (n) => `নমস্কার eZentix, ${n} বলছি।`,
  again: 'আবার পাঠান', againIn: (n) => `${n} সেকেন্ড পরে আবার পাঠান`,
  problems: {
    noNet: 'ইন্টারনেট নেই, বা আমাদের সার্ভার সাড়া দিচ্ছে না। আবার চেষ্টা করুন।', oops: 'কিছু একটা গোলমাল হয়েছে। আবার চেষ্টা করুন।', badPhone: 'ফোন নম্বরটা একবার দেখে নিন। 10টা সংখ্যা থাকার কথা।', closed: 'সাইন ইন এখনও চালু হয়নি। আমাদের WhatsApp-এ লিখুন।',
    justSent: 'একটু আগেই একটা কোড চাওয়া হয়েছে। সেটাই লিখুন, বা এক মিনিট পরে আবার চান।', codesToday: 'আজ এই নম্বরে অনেক বার কোড চাওয়া হয়েছে। আমাদের WhatsApp-এ লিখুন।', codesHour: 'অনেক বার কোড চাওয়া হয়েছে। এক ঘণ্টা পরে আবার চেষ্টা করুন।',
    badCode: 'কোডটা ভুল, বা পুরনো হয়ে গেছে। মিলিয়ে দেখুন, বা নতুন কোড চান।', tries: 'অনেক বার চেষ্টা হয়েছে। 15 মিনিট পরে আবার চেষ্টা করুন।', tooMany: 'একসঙ্গে অনেক বার পাঠানো হয়েছে। আমাদের ফোন করুন, বা এক ঘণ্টা পরে চেষ্টা করুন।',
    changed: 'আমরা এইমাত্র এটা ঠিক করেছি। আর এক বার দেখে নিন।', signedBack: 'আপনি আবার সাইন ইন করেছেন। বোতামটা আর এক বার টিপুন।', nothing: 'এই নম্বরে এখনও কিছু নেই। আমাদের লিখুন।',
  },
  measures: { takehome: 'হাতে থাকে', sales: 'বিক্রি', costs: 'খরচ', udhaar: 'বাকি পাওনা', bill: 'গড় বিল', orders: 'দিনে অর্ডার', customers: 'নতুন খদ্দের', waste: 'ফেলা যাওয়া খাবার', left: 'কাজ ছেড়েছেন', calls: 'Google থেকে ফোন', reviews: 'Google রিভিউ' },
  sources: { owner: 'আপনি জানিয়েছেন', zenos: 'Zen OS থেকে', google: 'Google থেকে', us: 'আমরা গুনেছি' },
  inMonth: (m) => `${m}`, more: (v, s, m, l) => `${l ? 'প্রথম গোনার' : 'শুরুর'} চেয়ে ${v} বেশি। ${m}-এ ছিল ${s}।`, less: (v, s, m, l) => `${l ? 'প্রথম গোনার' : 'শুরুর'} চেয়ে ${v} কম। ${m}-এ ছিল ${s}।`, same: (s, m, l) => `${l ? 'প্রথম গোনার' : 'শুরুর'} মতোই আছে। ${m}-এ ছিল ${s}।`,
  up: (s, m, l) => `${l ? 'প্রথম গোনার' : 'শুরুর'} চেয়ে বেশি। ${m}-এ ছিল ${s}।`, down: (s, m, l) => `${l ? 'প্রথম গোনার' : 'শুরুর'} চেয়ে কম। ${m}-এ ছিল ${s}।`,
  numbers: 'তখন আর এখন', period: 'দেখুন', p6: '6 মাস', p12: '1 বছর', pAll: 'আজ পর্যন্ত', then: 'যখন শুরু করি', thenLater: 'প্রথম গোনা', now: 'এখন', start: 'শুরু', everyMonth: 'প্রতি মাসের হিসেব', month: 'মাস',
  noNumbers: 'একসঙ্গে পুরো এক মাস হলে আপনার প্রথম হিসেব এখানে দেখা যাবে।', noReading: 'প্রথম মাস এখনও চলছে।', noNumbersLate: 'এখানে এখনও কোনও হিসেব নেই। কোনটা রাখতে চান, আমাদের জানান।', noReadingLate: 'এখনও কোনও মাসের হিসেব লেখা হয়নি।', noneThen: 'এই সময়ের কোনও হিসেব লেখা নেই।',
  agreeAsk: (v, m) => `আমরা শুরু করার আগে, ${m}-এর জন্য ${v} লিখেছি। ঠিক আছে?`, agreeAskLater: (v, m) => `প্রথম যে মাস গুনেছি, সেই ${m}-এর জন্য ${v} লিখেছি। ঠিক আছে?`, agreeWhy: 'আপনি হ্যাঁ বললে এটা আর কেউ বদলাতে পারবে না, আমরাও না।', yes: 'হ্যাঁ, ঠিক আছে', noTell: 'না, জানাতে চাই', noText: (n, v) => `আমার শুরুর হিসেব (${n}) ${v} নয়। ছিল: `,
  services: 'আমাদের থেকে যা নিয়েছেন', states: { waiting: 'শিগগির শুরু', running: 'চলছে', paused: 'আপাতত বন্ধ', done: 'শেষ' }, since: (d) => `${d} থেকে`,
  work: 'আমরা যা কাজ করেছি', doneCount: (n) => `${n}টা কাজ শেষ`, doing: 'এখন চলছে', next: 'এর পরে', finished: 'শেষ', see: 'খুলে দেখুন', all: 'সব দেখুন', noWork: 'এখনও কোনও কাজ শেষ হয়নি। হলে এখানে দেখা যাবে।',
  journey: 'আপনার পথচলা', firstWrote: 'আপনি প্রথম আমাদের লিখেছিলেন', firstMet: 'আমাদের প্রথম কথা হল', joined: 'আপনি আমাদের সঙ্গে যোগ দিলেন', firstService: (n) => `${n} শুরু হল`, sixMonths: 'একসঙ্গে 6 মাস', yearsIn: (n) => `একসঙ্গে ${n} বছর`, ahead: 'সামনে', everything: 'সব কিছু, দিন ধরে',
  bills: 'বিল আর দাম', bill: 'বিল', quote: 'দামের হিসেব', billStates: { sent: 'দেওয়া বাকি', agreed: 'রাজি হয়েছেন', paid: 'দেওয়া হয়েছে' }, quoteSent: 'আপনার হ্যাঁ-এর অপেক্ষায়', quoteYes: 'হ্যাঁ, শুরু করুন', agreedDue: (d) => `রাজি হয়েছেন। ${d}`, due: (d) => `${d}-এর মধ্যে দিন`, late: (d) => `দেওয়ার কথা ছিল ${d}`, paidOn: (d) => `দিয়েছেন ${d}`,
  need: 'কিছু দরকার?', needHelp: 'কোনও বদল, নতুন কাজ বা অসুবিধা। আমরা ফোন করব।', needLabel: 'নিজের মতো করে লিখুন', send: 'পাঠান', sent: 'পেয়েছি, আমরা ফোন করব।',
  kinds: { booking: 'আপনি ডেমো চেয়েছেন', quote: 'আপনি দাম জানতে চেয়েছেন', question: 'আপনি আমাদের লিখেছেন', request: 'আপনি কিছু চেয়েছেন' }, forDay: (d) => `${d}-এর জন্য`,
  changes: {
    demo_fixed: (d) => `ডেমো ঠিক হয়েছে: ${d.when}`, demo_asked: (d) => `ডেমো চাওয়া হয়েছে: ${d.when}`, demo_cancelled: () => 'ডেমো বাতিল', customer: () => 'আপনি আমাদের সঙ্গে যোগ দিলেন', quote_agreed: (d) => `এই দামে আপনি হ্যাঁ বলেছেন: ${d.title}`,
    service_waiting: (d) => `${d.name}: শিগগির শুরু`, service_running: (d) => `${d.name} শুরু হল`, service_paused: (d) => `${d.name} আপাতত বন্ধ`, service_done: (d) => `${d.name} শেষ হল`,
    work_done: (d) => `শেষ হল: ${d.title}`, start_agreed: (d) => `শুরুর হিসেব আপনি মেনে নিয়েছেন: ${d.measure}`, measure_removed: (d) => `এই হিসেব আর রাখছি না: ${d.measure}`,
  },
}

const hi = {
  signTitle: 'अपना खाता देखें', codeTitle: 'कोड लिखें',
  signHelp: 'जो फ़ोन नंबर आपने हमें दिया था, वही लिखें। कोई पासवर्ड याद नहीं रखना है।', phone: 'फ़ोन नंबर', sendCode: 'कोड भेजें', wait: 'एक मिनट',
  codeHelp: (p) => `अगर ${p} से पहले हमें लिखा गया है, तो उसके WhatsApp पर 6 अंकों का कोड आ रहा है।`, code: 'कोड', open: 'मेरा खाता खोलें', otherNumber: 'दूसरा नंबर डालें',
  newHere: 'यहाँ नए हैं?', sendWhatsApp: 'WhatsApp पर लिखें', opening: 'आपका खाता खुल रहा है', signAgain: 'फिर से साइन इन करें', signIn: 'साइन इन', notOpen: 'आपका खाता नहीं खुला', tryAgain: 'फिर कोशिश करें',
  write: 'हमें लिखें', call: 'फ़ोन करें', asked: 'आपने क्या पूछा', soFar: 'अब तक', offers: 'WhatsApp पर ऑफ़र भेजें', signedInAs: 'साइन इन नंबर', signOut: 'साइन आउट', language: 'भाषा',
  today: 'आज', tomorrow: 'कल (आने वाला)', yesterday: 'कल (बीता)', Morning: 'सुबह', Afternoon: 'दोपहर', Evening: 'शाम',
  withUs: (d, n) => `${d} से हमारे साथ हैं।${n ? ` ${n} हुए।` : ''}`, years: (n) => `${n} साल`, months: (n) => `${n} महीने`, and: '',
  demoFixed: (d) => `आपका डेमो तय है: ${d}।`, demoAsked: (d) => `आपने डेमो माँगा है: ${d}। समय तय करने के लिए हम फ़ोन करेंगे।`, gotIt: 'आपका संदेश मिल गया, हम फ़ोन करेंगे।',
  demoOver: (d) => `आपका डेमो तय था: ${d}। दूसरा दिन चाहिए या और जानना है, तो हमें लिखें।`, demoMissed: (d) => `आपने डेमो माँगा था: ${d}। वह दिन निकल गया। नया दिन तय करने के लिए हमें लिखें।`, demoOff: 'आपका डेमो रद्द हो गया। नया दिन तय करने के लिए हमें लिखें।', quoteHere: 'हमने आपको दाम का हिसाब भेजा है। नीचे देखें।', anyTime: 'यह हमारे यहाँ आपका अपना पेज है। जब चाहें लिखें या फ़ोन करें।',
  hello: 'नमस्ते eZentix, मेरा एक व्यापार है। मुझे आपसे बात करनी है।', helloFrom: (n) => `नमस्ते eZentix, ${n} की ओर से।`,
  again: 'फिर से भेजें', againIn: (n) => `${n} सेकंड बाद फिर से भेजें`,
  problems: {
    noNet: 'इंटरनेट नहीं है, या हमारा सर्वर जवाब नहीं दे रहा। फिर कोशिश करें।', oops: 'कुछ गड़बड़ हो गई। फिर कोशिश करें।', badPhone: 'फ़ोन नंबर एक बार देख लें। उसमें 10 अंक होने चाहिए।', closed: 'साइन इन अभी शुरू नहीं हुआ है। हमें WhatsApp पर लिखें।',
    justSent: 'अभी-अभी एक कोड माँगा गया है। वही लिखें, या एक मिनट बाद दूसरा माँगें।', codesToday: 'आज इस नंबर पर बहुत बार कोड माँगा गया है। हमें WhatsApp पर लिखें।', codesHour: 'बहुत बार कोड माँगा गया है। एक घंटे बाद फिर कोशिश करें।',
    badCode: 'कोड ग़लत है या पुराना हो गया है। मिलाकर देखें, या नया कोड माँगें।', tries: 'बहुत बार कोशिश हुई है। 15 मिनट बाद फिर कोशिश करें।', tooMany: 'एक साथ बहुत बार भेजा गया है। हमें फ़ोन करें, या एक घंटे बाद कोशिश करें।',
    changed: 'हमने इसे अभी-अभी ठीक किया है। एक बार फिर देख लें।', signedBack: 'आप फिर से साइन इन हो गए हैं। बटन एक बार और दबाएँ।', nothing: 'इस नंबर पर अभी कुछ नहीं है। हमें लिखें।',
  },
  measures: { takehome: 'हाथ में बचा', sales: 'बिक्री', costs: 'खर्च', udhaar: 'उधार वसूलना है', bill: 'औसत बिल', orders: 'दिन के ऑर्डर', customers: 'नए ग्राहक', waste: 'फेंका गया खाना', left: 'काम छोड़ गए', calls: 'Google से फ़ोन', reviews: 'Google रिव्यू' },
  sources: { owner: 'आपने बताया', zenos: 'Zen OS से', google: 'Google से', us: 'हमने गिना' },
  inMonth: (m) => `${m}`, more: (v, s, m, l) => `${l ? 'पहली गिनती' : 'शुरू'} से ${v} ज़्यादा। ${m} में ${s} था।`, less: (v, s, m, l) => `${l ? 'पहली गिनती' : 'शुरू'} से ${v} कम। ${m} में ${s} था।`, same: (s, m, l) => `${l ? 'पहली गिनती' : 'शुरू'} जितना ही। ${m} में ${s} था।`,
  up: (s, m, l) => `${l ? 'पहली गिनती' : 'शुरू'} से ज़्यादा। ${m} में ${s} था।`, down: (s, m, l) => `${l ? 'पहली गिनती' : 'शुरू'} से कम। ${m} में ${s} था।`,
  numbers: 'तब और अब', period: 'देखें', p6: '6 महीने', p12: '1 साल', pAll: 'आज तक', then: 'जब शुरू किया', thenLater: 'पहली गिनती', now: 'अब', start: 'शुरुआत', everyMonth: 'हर महीने का हिसाब', month: 'महीना',
  noNumbers: 'साथ में पूरा एक महीना होने पर आपका पहला हिसाब यहाँ दिखेगा।', noReading: 'पहला महीना अभी चल रहा है।', noNumbersLate: 'यहाँ अभी कोई हिसाब नहीं है। कौन सा रखना है, हमें बताएँ।', noReadingLate: 'अभी किसी महीने का हिसाब नहीं लिखा गया।', noneThen: 'इस समय का कोई हिसाब नहीं लिखा है।',
  agreeAsk: (v, m) => `हमारे शुरू करने से पहले, ${m} के लिए हमने ${v} लिखा है। सही है?`, agreeAskLater: (v, m) => `जो पहला महीना हमने गिना, उस ${m} के लिए हमने ${v} लिखा है। सही है?`, agreeWhy: 'आपके हाँ कहने के बाद इसे कोई नहीं बदल सकता, हम भी नहीं।', yes: 'हाँ, सही है', noTell: 'नहीं, बताना है', noText: (n, v) => `मेरा शुरू का हिसाब (${n}) ${v} नहीं है। वह था: `,
  services: 'आपने हमसे क्या लिया है', states: { waiting: 'जल्द शुरू', running: 'चल रहा है', paused: 'अभी रुका है', done: 'पूरा' }, since: (d) => `${d} से`,
  work: 'हमने क्या काम किया', doneCount: (n) => `${n} काम पूरे`, doing: 'अभी चल रहा है', next: 'इसके बाद', finished: 'पूरा', see: 'खोलकर देखें', all: 'सब देखें', noWork: 'अभी कोई काम पूरा नहीं हुआ। होने पर यहाँ दिखेगा।',
  journey: 'आपका सफ़र', firstWrote: 'आपने पहली बार हमें लिखा', firstMet: 'हमारी पहली बात हुई', joined: 'आप हमारे साथ जुड़े', firstService: (n) => `${n} शुरू हुआ`, sixMonths: 'साथ में 6 महीने', yearsIn: (n) => `साथ में ${n} साल`, ahead: 'आगे', everything: 'सब कुछ, दिन के हिसाब से',
  bills: 'बिल और दाम', bill: 'बिल', quote: 'दाम का हिसाब', billStates: { sent: 'देना बाकी', agreed: 'आपने हाँ कहा', paid: 'दे दिया' }, quoteSent: 'आपकी हाँ का इंतज़ार', quoteYes: 'हाँ, शुरू करें', agreedDue: (d) => `आपने हाँ कहा। ${d}`, due: (d) => `${d} तक दें`, late: (d) => `${d} को देना था`, paidOn: (d) => `${d} को दिया`,
  need: 'कुछ चाहिए?', needHelp: 'कोई बदलाव, नया काम या परेशानी। हम फ़ोन करेंगे।', needLabel: 'अपने शब्दों में लिखें', send: 'भेजें', sent: 'मिल गया, हम फ़ोन करेंगे।',
  kinds: { booking: 'आपने डेमो माँगा', quote: 'आपने दाम पूछा', question: 'आपने हमें लिखा', request: 'आपने कुछ माँगा' }, forDay: (d) => `${d} के लिए`,
  changes: {
    demo_fixed: (d) => `डेमो तय हुआ: ${d.when}`, demo_asked: (d) => `डेमो माँगा गया: ${d.when}`, demo_cancelled: () => 'डेमो रद्द', customer: () => 'आप हमारे साथ जुड़े', quote_agreed: (d) => `इस दाम पर आपने हाँ कहा: ${d.title}`,
    service_waiting: (d) => `${d.name}: जल्द शुरू`, service_running: (d) => `${d.name} शुरू हुआ`, service_paused: (d) => `${d.name} अभी रुका है`, service_done: (d) => `${d.name} पूरा हुआ`,
    work_done: (d) => `पूरा हुआ: ${d.title}`, start_agreed: (d) => `आपने शुरू का हिसाब माना: ${d.measure}`, measure_removed: (d) => `यह हिसाब अब नहीं रखते: ${d.measure}`,
  },
}

/* The words of one language, with its way of writing days and months. */
export function wordsFor(lang) {
  const w = { en, bn, hi }[lang] ?? en
  const locale = LOCALE[lang] ?? LOCALE.en
  const date = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })
  const day = (d) => {
    const now = dayOf()
    if (d === now) return w.today
    if (d === addDays(now, 1)) return w.tomorrow
    if (d === addDays(now, -1)) return w.yesterday
    return date(d)
  }
  /* For a day with a word joined to it. Bangla and Hindi cannot join one to
     "today" or "tomorrow", so there the date is written out. */
  const dayIn = lang === 'en' ? day : date
  const when = (d, time) => `${day(d)}${time ? `, ${w[time] ?? time}` : ''}`
  const whenIn = (d, time) => `${dayIn(d)}${time ? `, ${w[time] ?? time}` : ''}`
  const time = (at) => (lang === 'en' ? timeWords(at) : `${day(dayOf(at))}, ${new Date(at).toLocaleTimeString(locale, { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}`)
  const change = (h) => {
    const say = w.changes[h.code]
    return say ? say({ ...h.data, measure: w.measures[h.data?.key], when: h.data?.day ? when(h.data.day, h.data.time) : '' }) : null
  }
  return { ...w, day, dayIn, when, whenIn, time, change, monthName: (m, style) => monthWords(m, locale, style) }
}
export const measureName = (key) => en.measures[key]
export const sourceWords = { owner: 'The owner told us', zenos: 'Zen OS', google: 'Google', us: 'We counted' }
