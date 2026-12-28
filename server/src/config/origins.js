/*
 * Which sites may call the API, from CLIENT_ORIGIN. A browser sends the
 * site's address in one exact spelling, so small slips in ours (a slash at the
 * end, no https://, with or without www) are put right here. Otherwise every
 * form on the site would fail.
 */
const isLocal = (host) => host === 'localhost' || host.startsWith('[') || /^\d+(\.\d+){3}$/.test(host)

/* Every spelling to allow for one address, or null if it is not an address. */
function spellings(raw) {
  try {
    const typed = raw.trim()
    const guess = /^(localhost|127\.)/i.test(typed) ? `http://${typed}` : `https://${typed}`
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(typed) ? typed : guess)
    if (!['http:', 'https:'].includes(url.protocol) || (!isLocal(url.hostname) && !url.hostname.includes('.'))) return null
    if (isLocal(url.hostname)) return [url.origin]
    const other = url.hostname.startsWith('www.') ? url.host.slice(4) : `www.${url.host}`
    return [url.origin, `${url.protocol}//${other}`]
  } catch {
    return null
  }
}

export function readOrigins(setting) {
  const origins = new Set(), wrong = []
  for (const raw of String(setting ?? '').split(',').filter((s) => s.trim())) {
    const got = spellings(raw)
    if (got) got.forEach((o) => origins.add(o))
    else wrong.push(raw.trim())
  }
  return { origins, wrong }
}

export const onlyLocal = (origins) => [...origins].every((o) => isLocal(new URL(o).hostname))

/* For the cors package. A site we turn away is named in the log, once, because
   its visitors only see that the form did not work. */
export function corsOrigin(setting) {
  const { origins } = readOrigins(setting || 'http://localhost:5173')
  const told = new Set()
  return (origin, done) => {
    const ok = !origin || origins.has(origin)
    if (!ok && told.size < 20 && !told.has(origin)) {
      told.add(origin)
      console.warn(`[cors] turned away calls from ${JSON.stringify(origin.slice(0, 100))}. If that is our site, add it to CLIENT_ORIGIN`)
    }
    done(null, ok)
  }
}
