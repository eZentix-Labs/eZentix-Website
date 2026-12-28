import { useWords } from '../i18n'

export default function Faq({ list }) {
  const tr = useWords()
  return (
    <section className="band band--soft" aria-labelledby="faq">
      <div className="wrap faq">
        <h2 id="faq">{tr('What people ask us')}</h2>
        <div>
          {tr(list).map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary><span>{q}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /><path d="M12 5v14" /></svg></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
