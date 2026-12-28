import { createContext, Fragment, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { hasLangs, keepLang, keptLang, LANG_EVENT, readPath } from './paths'

export * from './paths'

/*
 * The site is written in English in the pages themselves. bn.js and hi.js map
 * each English line to Bangla or Hindi, so a line with no entry still shows,
 * in English. `npm run check:words` lists lines that are missing.
 *
 * English lives at /people, Bangla at /bn/people, Hindi at /hi/people.
 */
export const DATE_LOCALE = { en: 'en-IN', bn: 'bn-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn' }

const words = { en: {} }
const files = { bn: () => import('./bn'), hi: () => import('./hi') }

/* Loads a language before anything is shown in it. Weak internet gets a second try. */
const pause = () => new Promise((done) => { setTimeout(done, 800) })
export async function loadWords(lang) {
  if (!words[lang]) words[lang] = (await files[lang]().catch(() => pause().then(files[lang]))).default
}

const seen = {}
function translate(lang, value) {
  if (lang === 'en' || !words[lang]) return value
  if (typeof value === 'string') return words[lang][value] ?? value
  if (!value || typeof value !== 'object') return value
  const done = (seen[lang] ||= new WeakMap())
  if (!done.has(value)) {
    done.set(value, Array.isArray(value)
      ? value.map((v) => translate(lang, v))
      : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, translate(lang, v)])))
  }
  return done.get(value)
}

const Lang = createContext('en')
const onKept = (tell) => {
  window.addEventListener(LANG_EVENT, tell)
  return () => window.removeEventListener(LANG_EVENT, tell)
}
/* The address says which language. A page that exists only in English keeps the
   one the visitor was reading for its menu and footer. */
export function LangProvider({ children }) {
  const { lang: named, path } = readPath(useLocation().pathname)
  const kept = useSyncExternalStore(onKept, keptLang, () => 'en')
  const inAddress = hasLangs(path) || named !== 'en'
  const lang = inAddress ? named : kept
  const [, redraw] = useState(0)
  useEffect(() => { if (inAddress) keepLang(named) }, [inAddress, named])
  useEffect(() => {
    if (!words[lang]) loadWords(lang).then(() => redraw((n) => n + 1), () => {})
  }, [lang])
  return <Lang.Provider value={words[lang] ? lang : 'en'}>{children}</Lang.Provider>
}
export const useLang = () => useContext(Lang)

/*
 * const tr = useWords()
 *   tr('Next')                          one line
 *   tr(home)                            every line inside an object or list
 *   tr('From {price} a month', { price }) with values put in; elements are fine
 */
export function useWords() {
  const lang = useLang()
  return (value, put) => {
    const out = translate(lang, value)
    if (!put) return out
    const bits = out.split(/\{(\w+)\}/).map((s, i) => (i % 2 ? put[s] : s))
    return bits.some((b) => b && typeof b === 'object') ? bits.map((b, i) => <Fragment key={i}>{b}</Fragment>) : bits.join('')
  }
}
