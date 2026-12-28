/*
 * One source of truth for every absolute URL the site emits — canonical
 * tags, Open Graph, JSON-LD, and the sitemap generator all read from here.
 * Change the origin in this file and nothing else: index.html uses a
 * %ORIGIN% token that vite.config.js fills in from here.
 *
 * ORIGIN is the host Vercel actually serves, without a trailing slash.
 * The live project 308s ezentix.com -> www.ezentix.com, so www is the
 * only form that should ever appear in a canonical tag. If you flip the
 * primary domain in the Vercel dashboard, flip it here too: a canonical
 * that points at a redirect, or at a domain that does not resolve, is
 * the fastest way to keep a site out of Google.
 */
import { hasLangs, LANGS, pathIn, readPath } from '../i18n/paths.js'
import { SEO_BN, SEO_HI } from '../i18n/seo.js'

export const ORIGIN = 'https://www.ezentix.com'

export const BRAND = 'eZentix Labs'

/* Absolute URL for a site-relative path. */
export const abs = (path = '/') => `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`

/* The picture shown when a link is shared. Zen OS and ezRunner have their own;
   each exists in every language (og-zen-os-bn.jpg). */
export const ogImage = (full) => {
  const { lang, path } = readPath(full)
  const own = { '/zen-os': 'og-zen-os', '/ezrunner': 'og-ezrunner' }[path] || 'og-image'
  return abs(`/${own}${lang === 'en' ? '' : `-${lang}`}.jpg`)
}

/* The privacy, terms and refund texts are drafts until eZentix approves them.
   While this is true they say so, and search engines are told to leave them out.
   Set it to false once the texts are approved: nothing else has to change. */
export const LEGAL_DRAFT = true

/*
 * Every route the app serves, and how each should be treated by crawlers.
 * `indexable: false` routes are excluded from the sitemap and get a
 * robots noindex tag at runtime — /account is a signed-in-only portal and
 * has nothing a searcher could use. `written: true` pages still ship as full HTML.
 */
const page = (path, priority, changefreq = 'monthly') => ({ path, indexable: true, changefreq, priority })
export const ROUTES = [
  page('/', 1.0, 'weekly'),
  page('/zen-os', 0.9, 'weekly'),
  page('/ezrunner', 0.9),
  page('/people', 0.8),
  page('/process', 0.8),
  page('/platform', 0.8),
  page('/prosper', 0.8),
  page('/our-work', 0.7),
  page('/book-a-demo', 0.7),
  page('/work-with-us', 0.7),
  page('/about', 0.6),
  ...['/privacy', '/terms', '/refunds'].map((path) => ({ ...page(path, 0.2, 'yearly'), indexable: !LEGAL_DRAFT, written: true })),
  { path: '/account', indexable: false },
  { path: '/team', indexable: false },
]

/* Every public address, in every language it exists in. */
export const PUBLIC = ROUTES.filter((r) => r.indexable).flatMap((r) => LANGS.filter((l) => l.id === 'en' || hasLangs(r.path)).map((l) => ({ ...r, path: pathIn(l.id, r.path), page: r.path, lang: l.id })))
/* Pages people can open and read, but search engines may not list. */
export const UNLISTED = ROUTES.filter((r) => r.written && !r.indexable).map((r) => r.path)
export const isPublic = (full) => PUBLIC.some((r) => r.path === full)

/* The same page in the other languages: [['en-IN', url], ...] */
export const alternates = (full) => {
  const { path } = readPath(full)
  if (!isPublic(full) || !hasLangs(path)) return []
  return [...LANGS.map((l) => [l.html, abs(pathIn(l.id, path))]), ['x-default', abs(path)]]
}
export const pageSeo = (full) => {
  const { lang, path } = readPath(full)
  const own = { bn: SEO_BN, hi: SEO_HI }[lang]
  if (own) return own[path] || own.lost
  return PAGE_SEO[path] || PAGE_SEO.lost
}

// Shared by static HTML generation and client-side navigation.
export const PAGE_SEO = {
  '/': {
    title: 'eZentix Labs, Budbud: staff, systems, software and customers',
    description: 'eZentix Labs in Budbud, West Bengal helps shops, clinics, traders and restaurants earn more: good staff, a daily routine, software and more customers.',
  },
  '/zen-os': {
    title: 'Zen OS: restaurant billing software with no fee per order',
    description: 'Zen OS runs billing, tables, kitchen, stock and staff for restaurants in West Bengal. From ₹1,196 a month plus GST, unlimited waiters, no fee per order.',
  },
  '/ezrunner': {
    title: 'ezRunner: your own food delivery app | eZentix Labs',
    description: 'ezRunner is a food delivery app made for your restaurant, with your name, your menu and your prices. Live at Hotel Khoai from 1 January 2027. Ask us today.',
  },
  lost: {
    title: 'Page not found | eZentix Labs',
    description: 'This page has moved or does not exist.',
  },
  '/people': {
    title: 'Find and train staff for your business | eZentix Labs, Budbud',
    description: 'Need a cook, counter staff, a helper or a manager? We find people in West Bengal, talk to them for you, train them and handle their salary each month.',
  },
  '/process': {
    title: 'A daily routine your staff can follow | eZentix Labs, Budbud',
    description: 'We watch how your business runs, write simple checklists for opening, closing, cash, stock and cleaning, and teach your whole staff to follow them in a day.',
  },
  '/platform': {
    title: 'Business software from ₹25,000 | eZentix Labs, Budbud',
    description: 'Software made the way you work, from ₹25,000. Sales, bills, stock and udhaar on your phone, with a free website and your business on Google Maps as well.',
  },
  '/prosper': {
    title: 'More customers for your business | eZentix Labs, Budbud',
    description: 'We make reels, set up your business on Google, and send offers on WhatsApp so that more people come to your door in the slow hours, not only on Sundays.',
  },
  '/our-work': {
    title: 'Our work: Hotel Khoai runs on Zen OS | eZentix Labs',
    description: 'How Hotel Khoai runs 28 tables and a menu of 299 dishes on Zen OS, from the first order to the last bill of the night. Call them and ask what changed.',
  },
  '/about': {
    title: 'About eZentix Labs, Budbud, West Bengal',
    description: 'eZentix Labs is a registered company in Budbud, West Bengal. We bring good software, trained staff and more customers to local shops and restaurants.',
  },
  '/work-with-us': {
    title: 'Looking for work? Tell us about yourself | eZentix Labs',
    description: 'Looking for work as a cook, waiter, helper, driver, manager, sales person or developer in West Bengal? Answer ten short questions and send on WhatsApp.',
  },
  '/book-a-demo': {
    title: 'Book a free demo at your place | eZentix Labs, Budbud',
    description: 'Book a free demo at your own business in Purba Bardhaman, Paschim Bardhaman, Kolkata or Shantiniketan. Anywhere else, we show it to you on a video call.',
  },
  '/privacy': {
    title: 'Privacy policy | eZentix Labs',
    description: 'What details eZentix Labs asks for, why we ask, who can see them, how long we keep them, and how you can ask us to show, correct or delete your details.',
  },
  '/terms': {
    title: 'Terms of service | eZentix Labs',
    description: 'The terms for using the eZentix Labs website, Zen OS and our services, in plain words: what you pay, what you get, and what each of us is responsible for.',
  },
  '/refunds': {
    title: 'Refund and cancellation policy | eZentix Labs',
    description: 'When you can stop a plan or cancel a job with eZentix Labs, when you get money back, how long a refund takes, and how to ask us for one on WhatsApp today.',
  },
  '/account': {
    title: 'Your account | eZentix Labs',
    description: 'Sign in with your phone number to see what you asked us, when your demo is, and the work eZentix Labs does for your business. There is no password.',
  },
  '/team': {
    title: 'eZentix team',
    description: 'For the eZentix Labs team.',
  },
}
export const HOME_H1 = 'Earn more from your business. Run around less.'
