/*
 * Sends through WhatsApp's official Cloud API, either straight at Meta or
 * through 360dialog, which takes the same messages at its own address.
 * Until WA_TOKEN is set nothing is sent and the team page says so.
 * Setup: WHATSAPP.md.
 */
const env = (k) => process.env[k]?.trim() || ''
const through = () => env('WA_THROUGH') || 'meta'

export const waReady = () => Boolean(env('WA_TOKEN') && (through() === '360dialog' || env('WA_PHONE_ID')))

function door() {
  if (through() === '360dialog') return ['https://waba-v2.360dialog.io/messages', { 'D360-API-KEY': env('WA_TOKEN') }]
  const root = env('WA_GRAPH_URL') || 'https://graph.facebook.com/v24.0'
  return [`${root}/${env('WA_PHONE_ID')}/messages`, { Authorization: `Bearer ${env('WA_TOKEN')}` }]
}

/* WhatsApp may have taken the message although we got no proper answer. */
const unsure = (message) => Object.assign(new Error(message), { unsure: true })

/* Returns WhatsApp's id for the message. */
async function post(to, content) {
  const [url, headers] = door()
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, ...content }),
    signal: AbortSignal.timeout(15000),
  }).catch((err) => {
    /* These mean nobody was there to take it; anything else may have come after. */
    if (['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'].includes(err.cause?.code)) throw new Error('WhatsApp could not be reached')
    throw unsure('WhatsApp did not answer')
  })
  const data = await res.json().catch(() => ({}))
  const id = data.messages?.[0]?.id
  if (res.ok && !id) throw unsure('WhatsApp did not say if it took the message')
  if (!res.ok) throw new Error(data.error?.message || `WhatsApp answered ${res.status}`)
  return id
}

export const sendText = (to, text) => post(to, { type: 'text', text: { body: text, preview_url: false } })

const words = (list) => list.map((text) => ({ type: 'text', text }))
export const sendTemplate = (to, name, values) =>
  post(to, { type: 'template', template: { name, language: { code: 'en' }, components: [{ type: 'body', parameters: words(values) }] } })

/* A sign-in code goes in twice: in the text, and behind the copy button. */
export const sendCode = (to, code) =>
  post(to, {
    type: 'template',
    template: {
      name: 'login_code', language: { code: 'en' },
      components: [
        { type: 'body', parameters: words([code]) },
        { type: 'button', sub_type: 'url', index: '0', parameters: words([code]) },
      ],
    },
  })
