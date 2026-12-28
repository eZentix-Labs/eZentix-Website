import { Link, useLocation } from 'react-router-dom'
import { CONTACT } from '../data/content'
import { hasLangs, pathIn, readPath, useLang, useWords } from '../i18n'

/* The review build is one static page behind a private link, where only plain
   #names survive in the address. Everywhere else these are real routes. */
export const REVIEW = import.meta.env.MODE === 'review'
/* Opens a chat with @ezentix in the Instagram app or on the web. */
export const CONTACT_DM = 'https://ig.me/m/ezentix'
export const asset = (path) => `${import.meta.env.BASE_URL}${path}`
export const waLink = (text) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`

/* Review only: '/bn/zen-os' becomes #bn-zen-os, and '/zen-os#plan' becomes #plan. */
export const reviewName = (path, hash) => hash || path.slice(1).replace('/', '-') || 'home'

/* `to` is a page ('/', '/zen-os', '/people') or a section ('/#demo'). */
export function Go({ to, lang, children, ...rest }) {
  const { pathname } = useLocation()
  const reading = useLang()
  const [page, hash] = to.split('#')
  const now = readPath(pathname)
  const path = pathIn(lang || (hasLangs(now.path) ? now.lang : reading), page)
  if (hash && now.path === page && !lang) return <a href={`#${hash}`} {...rest}>{children}</a>
  if (REVIEW) return <a href={`#${reviewName(path, hash)}`} {...rest}>{children}</a>
  return <Link to={hash ? `${path}#${hash}` : path} {...rest}>{children}</Link>
}

/* A fixed message is translated here; one with the visitor's own picks in it
   arrives already in their language. */
export function WhatsApp({ text, children, className = 'btn', ...rest }) {
  const tr = useWords()
  return <a className={className} href={waLink(tr(text))} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>
}

/* Turns *stars* into a highlight. */
export const Marked = ({ text }) => text.split('*').map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : s))
