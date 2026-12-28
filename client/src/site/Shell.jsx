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

const ICONS = {
  youtube: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" /></svg>,
  instagram: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7C8.3 24 8.7 24 12 24s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z" /></svg>,
  facebook: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" /></svg>,
}

export function Footer() {
  const html = useHtmlLang()
  const tr = useWords()
  return (
    <footer className="foot" lang={html}>
      <div className="wrap">
        <div className="foot__in">
          <div className="foot__brand">
            <div className="foot__name"><Logo /><b>{tr('eZentix Labs')}</b></div>
            <p>EZENTIX LLP<br />{tr('Budbud, West Bengal')} <span className="num">713403</span></p>
            <ul className="foot__social" aria-label={tr('Follow us')}>
              {SOCIAL.map((s) => (
                <li key={s.id}><a className={`soc soc--${s.id}`} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} ${s.handle}`} title={s.label}>{ICONS[s.id]}</a></li>
              ))}
            </ul>
          </div>
          <nav className="foot__col" aria-label={tr('How we help')}>
            <h2>{tr('How we help')}</h2>
            <ul>{tr(HELP).map(([to, name]) => <li key={to}><Go to={to}>{name}</Go></li>)}</ul>
          </nav>
          <nav className="foot__col" aria-label={tr('Company')}>
            <h2>{tr('Company')}</h2>
            <ul>
              <li><Go to="/zen-os">Zen OS</Go></li>
              <li><Go to="/ezrunner">ezRunner</Go></li>
              <li><Go to="/our-work">{tr('Our work')}</Go></li>
              <li><Go to="/about">{tr('About us')}</Go></li>
              <li><Go to="/work-with-us">{tr('Jobs')}</Go></li>
              <li><Go to="/book-a-demo">{tr('Book a demo')}</Go></li>
            </ul>
          </nav>
          <div className="foot__col">
            <h2>{tr('Talk to us')}</h2>
            <ul>
              <li><a href={`tel:${CONTACT.phone}`} className="num">{CONTACT.phoneDisplay}</a></li>
              <li><a href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a></li>
              <li><a href={CONTACT_DM} target="_blank" rel="noopener noreferrer">{tr('Message us on Instagram')}</a></li>
              <li><a href={VIDEO_URL} target="_blank" rel="noopener noreferrer">{tr('Our video on YouTube')}</a></li>
            </ul>
          </div>
        </div>
        <div className="foot__base">
          <p>© {new Date().getFullYear()} EZENTIX LLP</p>
          <ul className="foot__law">
            <li><Go to="/privacy">{tr('Privacy')}</Go></li>
            <li><Go to="/terms">{tr('Terms')}</Go></li>
            <li><Go to="/refunds">{tr('Refunds')}</Go></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
