import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { abs, alternates, isPublic, ogImage, pageSeo } from '../seo/site'
import { LANGS, readPath } from '../i18n'
import { pageSchema } from '../seo/schema'

const upsertMeta = (key, value) => {
  const attr = key.startsWith('og:') ? 'property' : 'name'
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

/* After a new page opens, reading starts at its heading (or at the #section
   asked for), so a screen reader says where it is and Tab goes on from there.
   The first page, and the same page in another language, keep the focus. */
let last = null
function startReading(path, hash) {
  const before = last
  last = path
  if (before === null || before === path) return
  const el = (hash && document.getElementById(hash.slice(1))) || document.querySelector('#main h1') || document.getElementById('main')
  if (!el) return
  if (el.tabIndex < 0) el.tabIndex = -1
  el.focus({ preventScroll: true })
}

// The build emits these same values statically. Keep them in sync when
// navigating from page to page.
export default function Seo() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const path = pathname.startsWith('/team') ? '/team' : pathname.replace(/\/+$/, '') || '/'
    const page = pageSeo(path)
    const indexable = isPublic(path)
    const lang = LANGS.find((l) => l.id === readPath(path).lang)
    document.documentElement.lang = lang.html
    document.title = page.title
    upsertMeta('description', page.description)
    upsertMeta('robots', indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex')
    for (const prefix of ['og', 'twitter']) {
      upsertMeta(`${prefix}:title`, page.title)
      upsertMeta(`${prefix}:description`, page.description)
      upsertMeta(`${prefix}:image`, ogImage(path))
    }
    upsertMeta('og:url', abs(path))
    upsertMeta('og:locale', lang.og)
    upsertMeta('og:image:alt', page.title)
    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = abs(path)
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove())
    for (const [hreflang, href] of alternates(path)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'alternate', hreflang, href }))
    document.head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove())
    if (indexable) {
      const schema = document.createElement('script')
      schema.id = 'page-schema'
      schema.type = 'application/ld+json'
      schema.textContent = JSON.stringify(pageSchema(path))
      document.head.appendChild(schema)
    }
    startReading(readPath(path).path, hash)
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps -- a #section on the same page is the browser's job
  return null
}
