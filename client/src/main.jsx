import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/anek-bangla/wght.css'
import '@fontsource-variable/anek-devanagari/wght.css'
import App from './App'
import { hasLangs, keptLang, loadWords, readPath } from './i18n'
import { REVIEW } from './site/nav'
import './styles/site.css'

const root = document.getElementById('root')
const Router = REVIEW ? MemoryRouter : BrowserRouter
const app = (
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
)

/* The public pages ship already rendered (tools/prerender.mjs), so they are
   hydrated, once their language is here. The account page, the dev server and
   404.html, which answers for any address, are drawn from scratch. */
const show = () => {
  if (root.hasChildNodes() && !root.dataset.fresh) ReactDOM.hydrateRoot(root, app)
  else ReactDOM.createRoot(root).render(app)
}
const at = readPath(window.location.pathname)
const lang = hasLangs(at.path) ? at.lang : keptLang()
if (REVIEW) import('./review/pretend').then(show)
else if (lang === 'en') show()
else loadWords(lang).catch(() => {}).then(show)
