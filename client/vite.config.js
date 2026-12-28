import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { ORIGIN } from './src/seo/site.js'
import { renderPageHead } from './src/seo/head.js'

/* Emit route metadata and linked business/service JSON-LD in static HTML.
   The postbuild step applies the same metadata function to /account. */
const injectOrigin = () => ({
  name: 'inject-origin',
  /* 'pre' so the URLs are real before Vite parses the HTML: it decodes every
     href, and a bare % is not a valid URI. */
  transformIndexHtml: { order: 'pre', handler: (html) =>
      renderPageHead(html.replaceAll('%ORIGIN%', ORIGIN), '/'),
  },
})

/* `vite build --mode review` makes the private preview page. */
const reviewHead = {
  name: 'review-head',
  transformIndexHtml: (html) => html.replace('</title>', `</title>
  <meta name="claude:search" content="First review of the eZentix Labs website: a home page that follows the phone of one owner through a working day in motion graphics, and a Zen OS page with a 3D restaurant, a working table model and a plan calculator. Warm off-white with purple accents. Website preview, landing page, restaurant billing software." />`),
}

/* Without the server's address every form on the live site would fail, and only
   the visitor would notice. So the real build stops here instead. */
function needServerAddress(mode) {
  const value = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'VITE_').VITE_API_URL || ''
  let url = null
  try { url = new URL(value) } catch { /* said below */ }
  const local = ['localhost', '127.0.0.1'].includes(url?.hostname)
  if (url && (url.protocol === 'https:' || (local && url.protocol === 'http:')) && url.pathname === '/' && !url.search && !url.hash) return
  throw new Error(`VITE_API_URL is ${value ? `"${value}"` : 'missing'}. Set it to the server's address, such as https://api.example.com (https, nothing after the name), in Vercel under Settings, Environment Variables, then deploy again. To try a build on your own computer: VITE_API_URL=http://localhost:5000 npm run build`)
}

export default defineConfig(({ command, mode, isPreview }) => {
  if (command === 'build' && mode === 'production' && !isPreview) needServerAddress(mode)
  return {
    plugins: [react(), mode !== 'crm-review' && injectOrigin(), mode === 'review' && reviewHead],
    server: {
      port: 5173,
      /* Anything the app fetches under /api goes to the Express server,
         so the browser sees one origin and there is no CORS dance in
         development. */
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
    build: {
      ...(mode === 'crm-review' ? { rollupOptions: { input: 'crm-review.html' } } : {}),
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 700, // three.js, loaded after the text
    },
  }
})
