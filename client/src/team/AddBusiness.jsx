import { Link, useNavigate } from 'react-router-dom'
import { team } from './session'
import { SOURCES } from './words'
import { Choose, Field, Problem, useAction } from './parts'
import { useDraft } from './drafts'

const EMPTY = { phone: '', ownerName: '', name: '', type: '', area: '', source: 'phone' }

export default function AddBusiness() {
  const go = useNavigate()
  const [f, setF] = useDraft('add', EMPTY)
  const { busy, error, run } = useAction()
  const on = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  return (
    <div className="page page--narrow">
      <h1>Add someone</h1>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); run(async () => { const { id } = await team.add(f); setF(EMPTY); go(`/team/b/${id}`, { replace: true }) }) }}>
        <Field id="a-phone" label="Phone number" type="tel" required {...on('phone')} />
        <Field id="a-owner" label="Owner’s name" type="text" {...on('ownerName')} />
        <Field id="a-name" label="Business name" type="text" {...on('name')} />
        <Field id="a-type" label="Kind of business" type="text" {...on('type')} />
        <Field id="a-area" label="Place" type="text" {...on('area')} />
        <Choose id="a-source" label="How did they reach us?" options={SOURCES} {...on('source')} />
        <Problem>{error}</Problem>
        <div className="acts"><button className="btn" disabled={busy}>Add</button><Link className="btn btn--quiet" to="/team/all" onClick={() => setF(EMPTY)}>Cancel</Link></div>
      </form>
    </div>
  )
}
