import { useWords } from '../i18n'

/* How the save went, under the button that sent it. `saved` is what to say
   when it worked. */
export function SaveNote({ state, again, saved }) {
  const tr = useWords()
  return (
    <div role="status">
      {state === 'saving' && <p>{tr('Saving. Please keep this page open.')}</p>}
      {state === 'saved' && <p><b>{saved}</b></p>}
      {state === 'number' && <p className="send__bad">{tr('We could not save this with that phone number. Please check it, or press send in WhatsApp so it reaches us.')}</p>}
      {state === 'failed' && (
        <>
          <p className="send__bad">{tr('We could not save this. Please press send in WhatsApp so it reaches us, or try again here.')}</p>
          <button type="button" className="btn btn--quiet btn--small" style={{ marginTop: 12 }} onClick={again}>{tr('Try again')}</button>
        </>
      )}
    </div>
  )
}

/* Said when a box is full, so nothing is cut without a word. */
export function Full({ value = '', max }) {
  const tr = useWords()
  return <span role="status">{value.length >= max && <span className="small">{tr('This box is full. You can send us the rest on WhatsApp.')}</span>}</span>
}

/* A box people never see or reach. Whoever fills it in is a bot, and the
   server drops the form. */
export function Trap({ box }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
      <input ref={box} type="text" name="website" tabIndex={-1} autoComplete="off" data-1p-ignore="" data-lpignore="true" defaultValue="" />
    </div>
  )
}
