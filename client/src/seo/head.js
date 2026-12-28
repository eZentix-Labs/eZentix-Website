import { abs, alternates, isPublic, ogImage, pageSeo } from './site.js'
import { LANGS, readPath } from '../i18n/paths.js'
import { pageSchema } from './schema.js'

const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Used for both Vite's homepage and the separate account HTML document.
export function renderPageHead(html, path) {
  const page = pageSeo(path)
  const indexable = isPublic(path)
  const lang = LANGS.find((l) => l.id === readPath(path).lang)
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang.html}"`)
  html = html.replace(/<title>[^]*?<\/title>/, `<title>${escape(page.title)}</title>`)
  const meta = (key, value) => {
    const attr = key.startsWith('og:') ? 'property' : 'name'
    const tag = `<meta ${attr}="${key}" content="${escape(value)}" />`
    const pattern = new RegExp(`<meta ${attr}="${key}"[^>]*>`)
    html = pattern.test(html) ? html.replace(pattern, () => tag) : html.replace('</head>', `${tag}\n</head>`)
  }
  meta('description', page.description)
  meta('robots', indexable ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' : 'noindex')
  for (const prefix of ['og', 'twitter']) {
    meta(`${prefix}:title`, page.title)
    meta(`${prefix}:description`, page.description)
    meta(`${prefix}:image`, ogImage(path))
  }
  meta('og:url', abs(path))
  meta('og:locale', lang.og)
  meta('og:image:alt', page.title)
  html = html.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${abs(path)}" />`)
  html = html.replace(/\s*<link rel="alternate" hreflang[^>]*>/g, '')
  html = html.replace('</head>', `${alternates(path).map(([l, url]) => `<link rel="alternate" hreflang="${l}" href="${url}" />\n`).join('')}</head>`)
  html = html.replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[^]*?<\/script>/g, '')
  if (indexable) {
    const json = JSON.stringify(pageSchema(path)).replaceAll('<', '\\u003c')
    html = html.replace('</head>', `<script id="page-schema" type="application/ld+json">${json}</script>\n</head>`)
  }
  return html
}
