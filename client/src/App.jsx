import { Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Navigate, Routes, Route, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import Home from './pages/Home'
import ZenOS from './pages/ZenOS'
import { People, Platform, Process, Prosper } from './pages/Pillars'
import { About, BookDemo, Work } from './pages/Company'
import Join from './pages/Join'
import Legal from './pages/Legal'
import Lost from './pages/Lost'
import Runner from './pages/Runner'
import Safe, { lazyPage } from './components/Safe'
import { Footer, Header } from './site/Shell'
import { REVIEW } from './site/nav'
import { hasLangs, LangProvider, LANGS, loadWords, pathIn, readPath } from './i18n'
import useMotion from './site/useMotion'

const Account = lazyPage(() => import('./pages/Account'))
const Team = lazyPage(() => import('./pages/Team'))
const MadeUp = REVIEW ? lazyPage(() => import('./review/MadeUp')) : () => null

const PAGES = {
  '/': <Home />, '/zen-os': <ZenOS />, '/ezrunner': <Runner />, '/people': <People />, '/process': <Process />, '/platform': <Platform />, '/prosper': <Prosper />,
  '/our-work': <Work />, '/about': <About />, '/work-with-us': <Join />, '/book-a-demo': <BookDemo />,
  '/privacy': <Legal key="privacy" id="privacy" />, '/terms': <Legal key="terms" id="terms" />, '/refunds': <Legal key="refunds" id="refunds" />,
}

const Public = ({ children }) => <><Header /><Safe>{children}</Safe><Footer /></>

/* Holds the page's place, as tall as the account page at its shortest, so the
   footer does not jump when it arrives. */
const Coming = () => <main id="main" style={{ minHeight: '70svh' }} aria-busy="true" />

/* A new page opens at the top, or at the #section asked for. Going back returns
   to where the visitor was, a reload is left to the browser, and the same page
   in another language stays where it is. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const spots = {}
function Scroll() {
  const { pathname, hash, key } = useLocation()
  const how = useNavigationType()
  const last = useRef(null)
  const spot = `${pathname}${hash} ${key}`
  useBeforePaint(() => {
    const before = last.current
    last.current = pathname
    const section = hash && document.getElementById(hash.slice(1))
    const top = (y) => window.scrollTo({ top: y, behavior: 'instant' })
    if (before === null) {
      if (section && performance.getEntriesByType('navigation')[0]?.type === 'navigate') section.scrollIntoView({ behavior: 'instant' })
    } else if (how === 'POP') {
      if (before !== pathname) top(spots[spot] ?? 0)
    } else if (section) section.scrollIntoView({ behavior: 'instant' })
    else if (before === pathname || readPath(before).path !== readPath(pathname).path) top(0)
    const save = () => { spots[spot] = window.scrollY }
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [spot]) // eslint-disable-line react-hooks/exhaustive-deps -- the spot is the address
  return null
}

/* Review build only: the address carries a plain #name, which is either a page
   or a section of the page that is showing. */
function ReviewAddress() {
  const go = useNavigate()
  const { pathname } = useLocation()
  const at = useRef(pathname)
  at.current = pathname
  useEffect(() => {
    const read = async () => {
      const h = window.location.hash.slice(1)
      const [, lang = 'en', name] = h.match(/^(?:(bn|hi)(?:-|$))?(.*)$/)
      const page = !name || name === 'home' ? '/' : `/${name}`
      if (lang !== 'en') await loadWords(lang).catch(() => {})
      if (PAGES[page] || page === '/account' || page === '/team') go(pathIn(lang, page))
      else if (!document.getElementById(h)) go(`${pathIn(readPath(at.current).lang, '/')}#${h}`)
    }
    if (window.location.hash) read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once; the address does the rest
  return null
}

export default function App() {
  useMotion(useLocation().pathname)
  return (
    <LangProvider>
      {REVIEW && <ReviewAddress />}
      <Scroll />
      <Routes>
        {LANGS.flatMap(({ id }) => Object.entries(PAGES).filter(([path]) => id === 'en' || hasLangs(path)).map(([path, page]) => (
          <Route key={pathIn(id, path)} path={pathIn(id, path)} element={<Public>{page}</Public>} />
        )))}
        <Route path="/account" element={<Public><Suspense fallback={<Coming />}><MadeUp side="owner" /><Account /></Suspense></Public>} />
        <Route path="/team/*" element={<Safe><Suspense fallback={<Coming />}><MadeUp side="team" /><Team /></Suspense></Safe>} />
        {/* The legal and account pages have one address, whatever the language. */}
        {LANGS.filter((l) => l.id !== 'en').flatMap(({ id }) => ['/privacy', '/terms', '/refunds', '/account'].map((path) => <Route key={id + path} path={`/${id}${path}`} element={<Navigate to={path} replace />} />))}
        <Route path="*" element={<Public><Lost /></Public>} />
      </Routes>
    </LangProvider>
  )
}
