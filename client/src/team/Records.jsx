import { useCallback, useState } from 'react'
import { team } from './session'
import { measureName, sourceWords } from '../account/strings'
import { MEASURE_KEYS, addMonths, amountWords, dayInText, dayOf, monthWords } from './words'
import { Choose, Field, Problem, Sure, useAction, useFirstField, useFocusBack } from './parts'
import { dropDraft, hasDraft, useDraft, useEdits } from './drafts'

/* What a customer has with us. The team fills it in here and the owner sees
   it in their account. */
/* Only admins may see or write these; the server holds the same list. */
const MONEY = ['takehome', 'sales', 'costs', 'udhaar', 'bill']
const PILLARS = [['people', 'People'], ['process', 'Process'], ['platform', 'Platform'], ['prosper', 'Prosper']]
const OURS = {
  'Zen OS Starter': 'platform', 'Zen OS Growth': 'platform', 'Zen OS Full': 'platform', ezRunner: 'platform', Website: 'platform', 'Custom software': 'platform',
  'Finding staff': 'people', 'Training staff': 'people', 'Daily checklists': 'process', 'Stock rules': 'process', 'Google page': 'prosper', 'Facebook and Instagram': 'prosper',
}
const text = (k, label, more) => ({ k, label, type: 'text', ...more })
const pick = (k, label, options) => ({ k, label, options })
const day = (k, label) => ({ k, label, type: 'date' })
const link = { k: 'link', label: 'Link, if there is one', type: 'url', hint: 'Starts with https://', pattern: 'https://.*' }

const KINDS = {
  services: {
    title: 'What they bought', none: 'Nothing written down yet.', add: 'Add a service',
    fields: [text('name', 'Service', { required: true, list: 'ours' }), pick('pillar', 'Part of', PILLARS), pick('state', 'How is it going?', [['waiting', 'Starting soon'], ['running', 'Running'], ['paused', 'Paused'], ['done', 'Finished']]), day('startedOn', 'Started on'), text('note', 'A line for the owner', { maxLength: 300 })],
    empty: { pillar: 'platform', state: 'waiting' },
    guess: (f) => (OURS[f.name] ? { ...f, pillar: OURS[f.name] } : f),
    head: (s) => s.name, sub: (s) => s.startedOn && `${s.state === 'waiting' ? 'Planned for' : 'Started'} ${dayInText(s.startedOn)}`, body: (s) => s.note,
  },
  work: {
    title: 'Work and projects', none: 'No work written down yet.', add: 'Add work',
    fields: [text('title', 'What is it?', { required: true, maxLength: 140 }), pick('state', 'Where is it?', [['next', 'Next'], ['doing', 'Doing now'], ['done', 'Finished']]), day('day', 'Day'), text('service', 'For which service', { list: 'ours' }), text('text', 'What did it change for them?', { maxLength: 600 }), link],
    empty: { state: 'done' },
    head: (w) => w.title, sub: (w) => [w.day && dayInText(w.day), w.service].filter(Boolean).join(', '), body: (w) => w.text,
  },
  bills: {
    title: 'Bills and quotes', none: 'No bills yet.', add: 'Add a bill or quote',
    fields: [pick('kind', 'Which one?', [['bill', 'Bill'], ['quote', 'Quote']]), text('title', 'What is it for?', { required: true, maxLength: 140 }), text('amount', 'Amount with GST', { required: true, inputMode: 'decimal' }), text('number', 'Bill number'), pick('state', 'Where is it?', [['draft', 'Draft, owner cannot see it'], ['sent', 'Sent'], ['agreed', 'They said yes'], ['paid', 'Paid'], ['cancelled', 'Cancelled']]), day('day', 'Date'), day('dueOn', 'Pay by'), day('paidOn', 'Paid on'), link],
    empty: { kind: 'bill', state: 'draft' },
    head: (b) => b.title, sub: (b) => [amountWords(b.amount, 'rupees'), b.number, dayInText(b.day)].filter(Boolean).join(', '), body: (b) => (b.kind === 'bill' && b.state === 'sent' && b.dueOn ? `Pay by ${dayInText(b.dueOn)}` : ''),
  },
}
const optionName = (kind, item) => KINDS[kind].fields.find((f) => f.k === 'state').options.find(([v]) => v === item.state)?.[1]

export function Records({ id, kind, items, again }) {
  const [open, setOpen] = useState(null)
  const k = KINDS[kind]
  const done = () => { setOpen(null); again() }
  const button = useCallback((which) => `rec-${kind}-${which}`, [kind])
  useFocusBack(open, button)
  const draft = (which) => `rec:${id}:${kind}:${which}`
  return (
    <section className="recs">
      <h2>{k.title}</h2>
      <datalist id="ours">{Object.keys(OURS).map((n) => <option key={n} value={n} />)}</datalist>
      {items.length === 0 && open !== 'new' && <p className="none">{k.none}</p>}
      <ul className="rows">
        {items.map((it) => (open === it.id
          ? <li key={it.id} className="recs__form"><ItemForm id={id} kind={kind} item={it} draft={draft(it.id)} again={again} onDone={done} onClose={() => setOpen(null)} /></li>
          : (
            <li key={it.id} className="row">
              <span className="row__name"><span>{k.head(it)}</span>{hasDraft(draft(it.id)) && <span className="fresh">Not saved</span>}</span>
              <span className="row__sub">{[optionName(kind, it), k.sub(it)].filter(Boolean).join('. ')}{k.body(it) && <><br />{k.body(it)}</>}</span>
              <span className="row__right"><button id={button(it.id)} className="btn btn--quiet btn--small" onClick={() => setOpen(it.id)} aria-label={`Change ${k.head(it)}`}>Change</button></span>
            </li>
          )))}
      </ul>
      {open === 'new'
        ? <div className="recs__form"><ItemForm id={id} kind={kind} draft={draft('new')} again={again} onDone={done} onClose={() => setOpen(null)} /></div>
        : <button id={button('new')} className="btn btn--small" onClick={() => setOpen('new')}>{hasDraft(draft('new')) ? 'Finish what you were adding' : k.add}</button>}
    </section>
  )
}

function ItemForm({ id, kind, item, draft, again, onDone, onClose }) {
  const k = KINDS[kind]
  const f = useEdits(draft, item ?? k.empty)
  const { busy, error, run } = useAction()
  const form = useFirstField()
  const on = (key) => ({ value: f.value(key), onChange: (e) => { const typed = { [key]: e.target.value }; f.set(key === 'name' && k.guess ? k.guess(typed) : typed) } })
  const save = () => run(async () => {
    try {
      await (item ? team.changeItem(id, kind, item.id, { ...f.changes(), before: f.before() }) : team.addItem(id, kind, { ...k.empty, ...f.changes() }))
    } catch (err) {
      if (err.status === 412) { f.seen(); again() }
      throw err
    }
    f.saved()
    onDone()
  })
  const label = (x) => (x.k === 'startedOn' && f.value('state') === 'waiting' ? 'Starts on' : x.label)
  /* Paid on only matters once it is paid. */
  const fields = k.fields.filter((x) => x.k !== 'paidOn' || f.value('state') === 'paid')
  return (
    <form ref={form} className="stack stack--tight" onSubmit={(e) => { e.preventDefault(); if (item && !f.dirty) onClose(); else save() }}>
      {fields.map((x) => {
        const { k: key, label: _, options, ...rest } = x
        return options
          ? <Choose key={key} id={`r-${key}`} label={label(x)} options={options} {...on(key)} />
          : <Field key={key} id={`r-${key}`} label={label(x)} {...rest} {...on(key)} />
      })}
      <Problem>{error}</Problem>
      <div className="acts">
        <button className="btn btn--small" disabled={busy}>Save</button>
        <button type="button" className="btn btn--quiet btn--small" onClick={onClose}>Close</button>
        {f.dirty && <button type="button" className="plain" onClick={() => { f.drop(); onClose() }}>Forget my changes</button>}
      </div>
      {item && <Sure label="Delete" ask={`Delete “${k.head(item)}”? This cannot be undone.`} yes="Yes, delete it" busy={busy} onYes={() => run(async () => { await team.removeItem(id, kind, item.id); f.drop(); onDone() })} />}
    </form>
  )
}

/* ---------- numbers ---------- */
const addButton = () => 'n-add'
export function Numbers({ id, me, measures, again }) {
  const [adding, setAdding] = useState(null)
  useFocusBack(adding, addButton)
  const free = MEASURE_KEYS.filter((k) => !measures.some((m) => m.key === k) && (me.role === 'admin' || !MONEY.includes(k)))
  return (
    <section className="recs">
      <h2>Then and now</h2>
      <p className="none">Write what it was before we started, then one number each month. The owner sees both and agrees with the first.</p>
      {me.role !== 'admin' && <p className="none">Money numbers and bills show only to admins.</p>}
      {measures.map((m) => <Followed key={m.id} id={id} m={m} again={again} />)}
      {adding && free.length > 0
        ? <AddNumber id={id} keys={free} onDone={() => { setAdding(null); again() }} onClose={() => setAdding(null)} />
        : free.length > 0 && <button id="n-add" className="btn btn--small" onClick={() => setAdding('yes')}>Follow a number</button>}
    </section>
  )
}

const thisMonth = () => dayOf().slice(0, 7)
const monthsFrom = (first, last) => {
  const list = []
  for (let m = last; m >= first && list.length < 120; m = addMonths(m, -1)) list.push([m, monthWords(m)])
  return list
}

function AddNumber({ id, keys, onDone, onClose }) {
  const [f, setF] = useDraft(`measure:${id}`, { key: keys[0], start: '', month: addMonths(thisMonth(), -1), source: 'owner' })
  const form = useFirstField()
  const { busy, error, run } = useAction()
  const on = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  return (
    <form ref={form} className="recs__form stack stack--tight" onSubmit={(e) => { e.preventDefault(); run(async () => { await team.addMeasure(id, f); dropDraft(`measure:${id}`); onDone() }) }}>
      <Choose id="n-key" label="Which number?" options={keys.map((k) => [k, measureName(k)])} {...on('key')} />
      <Field id="n-start" label="Before we started" type="text" inputMode="decimal" required {...on('start')} />
      <Choose id="n-month" label="In which month was that?" options={monthsFrom(addMonths(thisMonth(), -36), thisMonth())} {...on('month')} />
      <Choose id="n-source" label="Where is it from?" options={Object.entries(sourceWords)} {...on('source')} />
      <Problem>{error}</Problem>
      <div className="acts"><button className="btn btn--small" disabled={busy}>Save</button><button type="button" className="btn btn--quiet btn--small" onClick={onClose}>Close</button></div>
    </form>
  )
}

function Followed({ id, m, again }) {
  const months = monthsFrom(addMonths(m.start.month, 1), thisMonth())
  const missing = months.filter(([x]) => !m.readings.some((r) => r.month === x))
  /* The oldest gap first, but not the month still running. */
  const nextUp = (missing.filter(([x]) => x < thisMonth()).at(-1) ?? missing[0] ?? months[0])?.[0]
  const [month, setMonth] = useState(null)
  const [taking, setTaking] = useState(null)
  const [value, setValue] = useDraft(`number:${m.id}`, '')
  const [fixing, setFixing] = useDraft(`start:${m.id}`, null)
  const { busy, error, run } = useAction()
  const at = month ?? nextUp
  const there = m.readings.find((r) => r.month === at)?.value ?? null
  const change = (c, after) => run(async () => {
    try {
      await team.changeMeasure(id, m.id, c)
    } catch (err) {
      if (err.status === 412) again()
      throw err
    }
    after()
    await again()
    return true
  })
  return (
    <article className="foll">
      <h3>{measureName(m.key)}</h3>
      <p>{amountWords(m.start.value, m.unit)} in {monthWords(m.start.month)}. {m.agreed ? 'The owner agreed.' : 'The owner has not agreed yet.'}</p>
      {!m.agreed && (fixing === null
        ? <button className="plain" onClick={() => setFixing(String(m.start.value))}>Correct the start</button>
        : <form className="foll__add" onSubmit={(e) => { e.preventDefault(); change({ start: fixing, before: m.start.value }, () => setFixing(null)) }}><Field id={`fix-${m.id}`} label="Before we started" type="text" inputMode="decimal" required value={fixing} onChange={(e) => setFixing(e.target.value)} /><button className="btn btn--small" disabled={busy}>Save</button></form>)}
      {months.length > 0 && (
        <form className="foll__add" onSubmit={(e) => { e.preventDefault(); change({ month: at, value, before: there }, () => { setValue(''); setMonth(null) }) }}>
          <Choose id={`m-${m.id}`} label="Month" options={months} value={at} onChange={(e) => setMonth(e.target.value)} />
          <Field id={`v-${m.id}`} label="Number" hint={there === null ? undefined : `Now ${amountWords(there, m.unit)}. Saving puts yours in its place`} type="text" inputMode="decimal" required value={value} onChange={(e) => setValue(e.target.value)} />
          <button className="btn btn--small" disabled={busy}>Save</button>
        </form>
      )}
      <Problem>{error}</Problem>
      {m.readings.length > 0 && (
        <details><summary>{m.readings.length} {m.readings.length === 1 ? 'month' : 'months'} written down</summary>
          <table className="months num"><tbody>
            {[...m.readings].reverse().map((r) => <tr key={r.month}><th scope="row">{monthWords(r.month)}</th><td>{amountWords(r.value, m.unit)}</td><td><button className="plain" disabled={busy} aria-label={`Take out ${monthWords(r.month)}`} onClick={() => setTaking(r)}>Take out</button></td></tr>)}
          </tbody></table>
          {taking && (
            <div className="sure" role="group" aria-label={`Take out ${monthWords(taking.month)}`}>
              <p>Take out {monthWords(taking.month)}, {amountWords(taking.value, m.unit)}?</p>
              <div className="acts">
                <button className="btn btn--small" disabled={busy} onClick={() => change({ month: taking.month, value: null, before: taking.value }, () => setTaking(null))}>Yes, take it out</button>
                <button className="btn btn--quiet btn--small" autoFocus onClick={() => setTaking(null)}>Keep it</button>
              </div>
            </div>
          )}
        </details>
      )}
      <Sure label="Stop following this" ask={`Stop following ${measureName(m.key)}? All its months are deleted, and this cannot be undone.`} yes="Yes, stop" no="Keep following" busy={busy} onYes={() => run(async () => { await team.removeMeasure(id, m.id); again(); return true })} />
    </article>
  )
}
