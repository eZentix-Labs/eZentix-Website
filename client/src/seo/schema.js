import { BRAND, abs, ogImage, pageSeo } from './site.js'
import { LANGS, readPath } from '../i18n/paths.js'
import { CONTACT, SOCIAL } from '../data/content.js'

/* What search engines are told about us. Say only what the pages say: a service
   is listed on its own page and on Home, in the words of that page. */
const businessId = abs('/#organization')
const siteId = abs('/#website')
const SERVICES = ['/people', '/process', '/platform', '/prosper']
const APPS = { '/zen-os': 'Zen OS', '/ezrunner': 'ezRunner' }

const business = {
  '@type': ['Organization', 'LocalBusiness'],
  '@id': businessId,
  name: BRAND,
  legalName: 'EZENTIX LLP',
  alternateName: ['eZentix', 'Ezentix Labs'],
  url: abs('/'),
  logo: abs('/logo.svg'),
  image: abs('/og-image.jpg'),
  description: 'eZentix Labs helps shops, clinics, traders, workshops and restaurants in West Bengal: staff found and trained, a daily routine, software and more customers.',
  telephone: CONTACT.phone,
  email: CONTACT.support,
  sameAs: SOCIAL.map((s) => s.href),
  address: { '@type': 'PostalAddress', addressLocality: 'Budbud', addressRegion: 'West Bengal', postalCode: '713403', addressCountry: 'IN' },
  areaServed: { '@type': 'State', name: 'West Bengal' },
  contactPoint: [{ '@type': 'ContactPoint', telephone: CONTACT.phone, email: CONTACT.support, contactType: 'customer support', availableLanguage: ['en', 'bn', 'hi'], areaServed: 'IN' }],
}

const about = (full) => {
  const { path } = readPath(full)
  const url = abs(full)
  const { title, description } = pageSeo(full)
  if (APPS[path]) return { '@type': 'SoftwareApplication', '@id': `${url}#app`, name: APPS[path], applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url, description, publisher: { '@id': businessId } }
  return { '@type': 'Service', '@id': `${url}#service`, name: title.split(' | ')[0], url, description, provider: { '@id': businessId }, areaServed: { '@type': 'State', name: 'West Bengal' } }
}

export function pageSchema(full) {
  const { lang, path } = readPath(full)
  const { title, description } = pageSeo(full)
  const all = [...Object.keys(APPS), ...SERVICES]
  const told = path === '/' ? all : all.filter((p) => p === path)
  const inThisLanguage = (p) => (lang === 'en' ? p : `/${lang}${p}`)
  const things = told.map((p) => about(inThisLanguage(p)))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      business,
      { '@type': 'WebSite', '@id': siteId, url: abs('/'), name: BRAND, alternateName: 'eZentix', inLanguage: LANGS.map((l) => l.html), publisher: { '@id': businessId } },
      {
        '@type': 'WebPage', '@id': `${abs(full)}#webpage`, url: abs(full), name: title, description,
        inLanguage: LANGS.find((l) => l.id === lang).html, primaryImageOfPage: ogImage(full),
        isPartOf: { '@id': siteId }, about: { '@id': things.length === 1 ? things[0]['@id'] : businessId },
      },
      ...things,
    ],
  }
}
