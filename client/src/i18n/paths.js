/* Languages and addresses. Plain JavaScript, because the build tools read it. */
export const LANGS = [
  { id: 'en', name: 'English', html: 'en-IN', og: 'en_IN' },
  { id: 'bn', name: 'বাংলা', html: 'bn-IN', og: 'bn_IN' },
  { id: 'hi', name: 'हिन्दी', html: 'hi-IN', og: 'hi_IN' },
]

/* '/bn/people' -> { lang: 'bn', path: '/people' } */
export function readPath(pathname) {
  const [, first, ...rest] = pathname.split('/')
  if (first === 'bn' || first === 'hi') return { lang: first, path: `/${rest.join('/')}`.replace(/(.)\/$/, '$1') }
  return { lang: 'en', path: pathname.replace(/(.)\/$/, '$1') || '/' }
}

/* Pages in English only: the legal drafts and the signed-in pages. */
const ENGLISH_ONLY = /^\/(privacy|terms|refunds|account|team)(\/|$)/
export const hasLangs = (path) => !ENGLISH_ONLY.test(path)
/* The language the visitor last read. The pages above have no address of their
   own in Bangla or Hindi, so there the menu and the footer follow this. The
   account page reads and writes the same name, then fires the event. */
const KEPT = 'ez.lang'
export const LANG_EVENT = 'ez-lang'
let memory = 'en'
export function keptLang() {
  let v = memory
  try { v = window.localStorage.getItem(KEPT) || v } catch { /* private window */ }
  return LANGS.some((l) => l.id === v) ? v : 'en'
}
export function keepLang(id) {
  if (id === keptLang()) return
  memory = id
  try { window.localStorage.setItem(KEPT, id) } catch { /* private window */ }
  window.dispatchEvent(new Event(LANG_EVENT))
}
export const pathIn = (lang, path) => (lang === 'en' || !hasLangs(path) ? path : `/${lang}${path === '/' ? '' : path}`)
