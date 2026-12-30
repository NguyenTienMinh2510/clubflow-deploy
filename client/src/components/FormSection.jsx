// One block of a long form: a tinted heading with an icon, and on the right how far it is filled in.
import './FormSection.css'

const icons = {
  text: 'M5 4h14v16H5z M9 9h6M9 13h6M9 17h3',
  calendar: 'M4 6h16v14H4z M4 10h16M8 3v4m8-4v4',
  people:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6 M16 4.5a3.5 3.5 0 0 1 0 6.5 M18 14.5c2 .8 3 2.800 3 5.500',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  door: 'M6 21V4h12v17 M3 21h18 M14 12v1',
}

export default function FormSection({ id, icon, tone = 'blue', title, hint, state, done, className = '', children }) {
  return (
    <section className={`card form-section tone-${tone} ${className}`} aria-labelledby={id}>
      <header>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d={icons[icon]} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div>
          <h2 id={id}>{title}</h2>
          {hint && <p>{hint}</p>}
        </div>
        {state && <span className={`section-state${done ? ' is-done' : ''}`}>{state}</span>}
      </header>
      <div className="form">{children}</div>
    </section>
  )
}
