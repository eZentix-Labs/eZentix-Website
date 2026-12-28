import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { reachable } from '../components/Safe'
import { CONTACT, SOCIAL } from '../data/content'
import { VIDEO_URL, WA } from './copy'
import { CONTACT_DM, Go, REVIEW, reviewName, WhatsApp } from './nav'
import { hasLangs, keepLang, LANGS, loadWords, pathIn, readPath, useLang, useWords } from '../i18n'

const MAIN = [['/zen-os', 'Zen OS'], ['/ezrunner', 'ezRunner'], ['/our-work', 'Our work'], ['/about', 'About us'], ['/work-with-us', 'Jobs']]
const HELP = [['/people', 'People', 'Staff, found and trained'], ['/process', 'Process', 'A daily routine that holds'], ['/platform', 'Platform', 'Software and your own website'], ['/prosper', 'Prosper', 'More customers']]

/* Same page, other language, same #section. The words are fetched before the
   page changes. A page that exists only in English changes its menu and footer.
   The account page has its own language buttons. */
function Languages() {
  const { pathname, hash } = useLocation()
  const { path } = readPath(pathname)
  const go = useNavigate()
  const lang = useLang()
  if (path === '/account') return null
  const own = hasLangs(path)
  const pick = async (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    const to = `${pathIn(id, path)}${hash}`
    try { await loadWords(id) } catch {
      /* The site may have changed since this page was opened: ask for it whole. */
      if (own && !REVIEW && await reachable(to)) window.location.assign(to)
      return
    }
    if (!own) keepLang(id)
    else if (REVIEW) window.location.hash = reviewName(pathIn(id, path))
    else go(to)
  }
  return (
    <ul className="tongues">
      {LANGS.map((l) => <li key={l.id}><Go to={REVIEW ? path : `${path}${hash}`} lang={l.id} hrefLang={own ? l.html : undefined} aria-current={l.id === lang ? 'true' : undefined} onClick={(e) => pick(e, l.id)}><span lang={l.html}>{l.name}</span></Go></li>)}
    </ul>
  )
}

/* On a page that is only in English the menu may still be Bangla or Hindi. */
const useHtmlLang = () => { const lang = useLang(); return LANGS.find((l) => l.id === lang).html }

export function Header() {
  const html = useHtmlLang()
  const tr = useWords()
  const [open, setOpen] = useState(false)
  const { pathname: full, hash } = useLocation()
  const { path: pathname } = readPath(full)
  useEffect(() => setOpen(false), [full, hash])
  useEffect(() => {
    if (!open) return undefined
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); document.getElementById('menu-button')?.focus() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])
  const here = (to) => (pathname === to ? 'page' : undefined)
  return (
    <><nav className="langbar" lang={html} aria-label={tr('Language')}><div className="wrap"><Languages /></div></nav>
    <header className="top" lang={html}>
      <a className="skip" href="#main">{tr('Skip to the page')}</a>
      <div className="wrap top__in">
        <Go to="/" className="brand"><Logo /><span>{tr('eZentix Labs')}</span></Go>
        <nav aria-label={tr('Main')}>
          {tr(MAIN).map(([to, name]) => <Go key={to} to={to} className="wide-only" aria-current={here(to)}>{name}</Go>)}
          <Go to="/account" className="wide-only">{tr('My account')}</Go>
          <button type="button" id="menu-button" className="menu-b" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
            <span className="wide-only">{tr('What we do')}</span><span className="slim-only">{tr('Menu')}</span>
            <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5" /></svg>
          </button>
          <WhatsApp text={WA.hello} className="btn btn--small">{tr('WhatsApp us')}</WhatsApp>
        </nav>
      </div>
      <div className="menu" id="menu" hidden={!open}>
        <div className="wrap" onClick={(e) => e.target.closest('a') && setOpen(false)}>
          <ul className="menu__help">
            {tr(HELP).map(([to, name, line], i) => <li key={to} style={{ '--i': i }}><Go to={to} aria-current={here(to)}><b>{name}</b><span>{line}</span></Go></li>)}
          </ul>
          <ul className="menu__main slim-only">
            {tr(MAIN).map(([to, name]) => <li key={to}><Go to={to} aria-current={here(to)}>{name}</Go></li>)}
            <li><Go to="/book-a-demo">{tr('Book a demo')}</Go></li>
            <li><Go to="/account">{tr('My account')}</Go></li>
            <li><a href={CONTACT_DM} target="_blank" rel="noopener noreferrer">{tr('Message us on Instagram')}</a></li>
          </ul>
        </div>
      </div>
    </header></>
  )
}

export function Footer() {
  const html = useHtmlLang()
  const tr = useWords()
  return (
    <footer className="foot" lang={html}>
      <div className="wrap foot__in">
        <div className="foot__name"><Logo /><p>EZENTIX LLP<br />{tr('Budbud, West Bengal')} <span className="num">713403</span></p></div>
        <ul>{tr(HELP).map(([to, name]) => <li key={to}><Go to={to}>{name}</Go></li>)}</ul>
        <ul>
          <li><Go to="/zen-os">Zen OS</Go></li>
          <li><Go to="/ezrunner">ezRunner</Go></li>
          <li><Go to="/our-work">{tr('Our work')}</Go></li>
          <li><Go to="/about">{tr('About us')}</Go></li>
          <li><Go to="/work-with-us">{tr('Jobs')}</Go></li>
          <li><Go to="/book-a-demo">{tr('Book a demo')}</Go></li>
        </ul>
        <ul>
          <li><a href={`tel:${CONTACT.phone}`} className="num">{CONTACT.phoneDisplay}</a></li>
          <li><a href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a></li>
          <li><a href={CONTACT_DM} target="_blank" rel="noopener noreferrer">{tr('Message us on Instagram')}</a></li>
          {SOCIAL.map((s) => <li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.label} {s.handle}</a></li>)}
          <li><a href={VIDEO_URL} target="_blank" rel="noopener noreferrer">{tr('Our video on YouTube')}</a></li>
        </ul>
        <ul className="foot__law">
          <li><Go to="/privacy">{tr('Privacy')}</Go></li>
          <li><Go to="/terms">{tr('Terms')}</Go></li>
          <li><Go to="/refunds">{tr('Refunds')}</Go></li>
        </ul>
      </div>
    </footer>
  )
}
