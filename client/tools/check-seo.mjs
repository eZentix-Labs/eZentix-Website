import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { PAGE_SEO, HOME_H1, PUBLIC, ROUTES, UNLISTED, abs, pageSeo, alternates, ogImage } from '../src/seo/site.js'
import { CONTACT, SOCIAL } from '../src/data/content.js'
import { home as copy, zen as zenCopy } from '../src/site/copy.js'
import { imageVariants } from '../src/data/image-variants.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => readFileSync(resolve(root, file), 'utf8')
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;')
const home = read('dist/index.html')
const account = read('dist/account.html')
const zen = read('dist/zen-os.html')
const rest = ROUTES.filter((r) => r.indexable && !['/', '/zen-os'].includes(r.path)).map((r) => [r.path, read(`dist${r.path}.html`)])
for (const [path, html] of rest) assert.equal((html.match(/<h1[ >]/g) || []).length, 1, path)
for (const [path, html] of [['/', home], ['/zen-os', zen], ['/account', account], ...rest]) {
  const head = html.split('</head>')[0]
  const page = PAGE_SEO[path]
  assert.equal((head.match(/<title>/g) || []).length, 1)
  assert(head.includes(`<title>${escape(page.title)}</title>`))
  assert(page.description.length >= 140 && page.description.length <= 160, `${path} description is ${page.description.length}`)
  assert(head.includes(`<meta name="description" content="${escape(page.description)}"`))
  assert(head.includes(`<link rel="canonical" href="${abs(path)}"`))
  for (const prefix of ['og', 'twitter']) {
    const attr = prefix === 'og' ? 'property' : 'name'
    assert(head.includes(`<meta ${attr}="${prefix}:title" content="${escape(page.title)}"`))
    assert(head.includes(`<meta ${attr}="${prefix}:description" content="${escape(page.description)}"`))
  }
  assert(!/%(?:ORIGIN|SAME_AS)%/.test(html))
  assert(html.includes('<html lang="en-IN"') && head.includes('name="viewport"'))
}
assert.equal((home.match(/<h1[ >]/g) || []).length, 1)
assert(home.includes(`<h1>${HOME_H1}</h1>`))
assert.equal((zen.match(/<h1[ >]/g) || []).length, 1)
for (const p of copy.pillars) assert(home.includes(escape(p.body)), 'Pillar copy must be prerendered')
for (const p of zenCopy.steps) assert(zen.includes(escape(p.body)), 'Zen OS copy must be prerendered')
const graph = JSON.parse(home.match(/<script[^>]*type="application\/ld\+json"[^>]*>([^]*?)<\/script>/)[1])['@graph']
const business = graph.find((n) => Array.isArray(n['@type']) && n['@type'].includes('LocalBusiness'))
assert(business['@type'].includes('Organization'))
assert.equal(business.address.addressLocality, 'Budbud')
assert.equal(business.telephone, CONTACT.phone)
assert.deepEqual(business.sameAs, SOCIAL.map((s) => s.href))
assert.equal(graph.filter((n) => n['@type'] === 'Service').length, 4)
for (const path of UNLISTED) {
  const html = read(`dist${path}.html`)
  assert(html.includes('name="robots" content="noindex"') && !html.includes('application/ld+json') && !html.includes('hreflang='), `${path} must stay out of search`)
  assert(/<h1[ >]/.test(html), `${path} must still be readable`)
  assert(!read('public/sitemap.xml').includes(`${path}<`), `${path} is in the sitemap`)
}
assert(!account.includes('application/ld+json'), 'Private route must not ship homepage schema')
assert(account.includes('name="robots" content="noindex"'))
assert(account.includes('<div id="root"></div>'), 'Private route must not ship homepage body')
assert(!read('public/robots.txt').includes('Disallow: /account'))
assert(!read('public/sitemap.xml').includes('/account'))
assert(!read('public/sitemap.xml').includes('<lastmod>'))
const before = read('public/sitemap.xml')
execFileSync(process.execPath, ['tools/gen-sitemap.mjs'], { cwd: root })
assert.equal(read('public/sitemap.xml'), before, 'Sitemap must be stable across builds')
const config = JSON.parse(read('vercel.json'))
assert(config.headers.find((r) => r.source === '/account').headers.some((h) => h.key === 'X-Robots-Tag' && h.value === 'noindex'))
assert(!config.rewrites?.some((r) => r.source === '/account' && r.destination === '/'))
const icon = await sharp(resolve(root, 'public/apple-touch-icon.png')).metadata()
assert(icon.format === 'png' && icon.width === 180 && icon.height === 180)
for (const variant of Object.values(imageVariants)) {
  for (const candidate of variant.srcSet.split(', ')) {
    const [url, width] = candidate.split(' ')
    const image = resolve(root, `public${url}`)
    assert(existsSync(image))
    assert.equal((await sharp(image).metadata()).width, Number.parseInt(width))
    assert(existsSync(resolve(root, `dist${url}`)), 'Responsive asset must be deployed')
  }
}
for (const [, href] of home.matchAll(/href="#([^"]+)"/g)) assert(home.includes(`id="${href}"`))
for (const { path, page, lang } of PUBLIC) {
  const html = read(path === '/' ? 'dist/index.html' : page === '/' ? `dist${path}/index.html` : `dist${path}.html`)
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, path)
  assert.equal((html.match(/rel="alternate" hreflang/g) || []).length, alternates(path).length, path)
  assert(html.includes(`<html lang="${lang}-IN"`) && html.includes(`rel="canonical" href="${abs(path)}"`), path)
  assert(html.includes(`content="${ogImage(path)}"`) && existsSync(resolve(root, `dist${new URL(ogImage(path)).pathname}`)), `${path} share picture`)
  const told = JSON.parse(html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([^]*?)<\/script>/)[1])['@graph']
  const webpage = told.find((n) => n['@type'] === 'WebPage')
  assert(webpage.url === abs(path) && webpage.name === pageSeo(path).title && webpage.inLanguage === `${lang}-IN`, `${path} has another page's entry`)
  for (const n of told.filter((x) => ['Service', 'SoftwareApplication'].includes(x['@type']))) assert(PUBLIC.some((r) => abs(r.path) === n.url), `${n.url} is not a page`)
  if (lang !== 'en') assert(/[\u0900-\u09ff]/.test(html.match(/<title>(.*?)<\/title>/)[1]) && /<h1[^>]*>[^<]*[\u0900-\u09ff]/.test(html), `${path} is not translated`)
}
const lost = read('dist/404.html')
assert(lost.includes('name="robots" content="noindex"') && lost.includes('data-fresh'))
console.log('PASS: route heads, prerendered copy, schemas, crawl rules, stable sitemap, icon, responsive assets and internal anchors.')
