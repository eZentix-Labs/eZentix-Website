import { Component, lazy } from 'react'
import { useLocation } from 'react-router-dom'
import { REVIEW } from '../site/nav'
import { useWords } from '../i18n'

export const reachable = (url) => fetch(url, { cache: 'no-store' }).then((r) => r.ok, () => false)

/* After a new release the files an open tab asks for are gone. A reload brings
   the new ones. Once a minute at most, and only if the site answers. */
async function reloadOnce() {
  if (REVIEW) return false
  try {
    if (Date.now() - Number(window.sessionStorage.getItem('ez.reload')) < 60000) return false
    if (!(await reachable(window.location.href))) return false
    window.sessionStorage.setItem('ez.reload', Date.now())
  } catch { return false }
  window.location.reload()
  return true
}

const pause = () => new Promise((done) => { setTimeout(done, 800) })

/* A page kept in its own file. It is asked for twice before we give up. */
export const lazyPage = (load) => lazy(() => load().catch(() => pause().then(load)).catch(async (err) => {
  if (await reloadOnce()) return new Promise(() => {}) // the browser is reloading
  throw err
}))

function Sorry() {
  const tr = useWords()
  return (
    <main id="main" className="lost">
      <div className="wrap" role="alert">
        <h1>{tr('This page did not open')}</h1>
        <p className="lead">{tr('Your internet may be weak just now. Please try again.')}</p>
        <div className="acts"><button type="button" className="btn" onClick={() => window.location.reload()}>{tr('Try again')}</button></div>
      </div>
    </main>
  )
}

/* If a page breaks, the menu and the footer stay, and so does a way on. */
class Net extends Component {
  state = { broken: false }

  static getDerivedStateFromError() { return { broken: true } }

  componentDidUpdate(before) {
    if (this.state.broken && before.at !== this.props.at) this.setState({ broken: false })
  }

  render() { return this.state.broken ? <Sorry /> : this.props.children }
}

export default function Safe({ children }) {
  return <Net at={useLocation().pathname}>{children}</Net>
}
