import { t, dateFormat } from '../lib/i18n.js'
// The three dates of a campaign on one line. A point opens a small panel with its field and a month.
// The field takes typing and the keyboard; the month is the same choice for the mouse, so it is not in the tab order.
import { useRef, useState } from 'react'
import DateTimeField from './DateTimeField.jsx'
import './CampaignTimeline.css'

const GAP = 8
const DAY = 24 * 60 * 60 * 1000
const utc = (options) => dateFormat({ timeZone: 'UTC', ...options })
const short = utc({ weekday: 'short', day: 'numeric', month: 'short' })
const monthName = utc({ month: 'long', year: 'numeric' })
const addDays = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY
const days = (count) => (count === 1 ? t('{count} day', { count }) : t('{count} days', { count }))
function shiftMonth(month, by) {
  const [year, index] = month.split('-').map(Number)
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7)
}

const POINTS = [
  { name: 'opensAt', point: 'Opens', label: 'Applications open', time: '00:00:00' },
  { name: 'closesAt', point: 'Closes', label: 'Applications close', time: '23:59:00' },
  { name: 'interviewDate', point: 'Interviews', label: 'Interview date' },
]

// interviewLock: shown in place of the interview field when that date is changed on another page
export default function CampaignTimeline({ values, errors, disabled, interviewLock, onChange }) {
  const [picked, setPicked] = useState('closesAt')
  const dates = POINTS.map(({ name }) => (values[name] ?? '').slice(0, 10))
  const [open, close, interview] = dates
  const index = POINTS.findIndex(({ name }) => name === picked)
  const point = POINTS[index]
  const [month, setMonth] = useState((dates[index] || open || interview).slice(0, 7))
  const locked = picked === 'interviewDate' && interviewLock
  const min = index && dates[index - 1] ? addDays(dates[index - 1], picked === 'interviewDate' ? 1 : 0) : undefined

  const panel = useRef(null)
  const opener = useRef(null)
  const [isOpen, setIsOpen] = useState(false)

  function pick(i, button) {
    setPicked(POINTS[i].name)
    if (dates[i]) setMonth(dates[i].slice(0, 7))
    opener.current = button
    panel.current.showPopover()
  }
  // The panel is in the top layer, so no card cuts it off: place it under the point, inside the window
  function place(event) {
    setIsOpen(event.newState === 'open')
    if (event.newState !== 'open') return
    const point = opener.current.getBoundingClientRect()
    const { width } = panel.current.getBoundingClientRect()
    const page = document.documentElement
    const left = Math.min(point.left + point.width / 2 - width / 2, page.clientWidth - width - GAP)
    panel.current.style.left = `${Math.max(GAP, left) + window.scrollX}px`
    panel.current.style.top = `${point.bottom + GAP + window.scrollY}px`
  }
  function change(value) {
    if (value) setMonth(value.slice(0, 7))
    onChange(picked, value)
  }
  function choose(date) {
    change(point.time ? `${date}T${values[picked]?.slice(11) || point.time}` : date)
    panel.current.hidePopover()
    opener.current.focus()
  }

  return (
    <div className="campaign-timeline">
      <ol>
        {POINTS.map(({ name, point: title, time }, i) => (
          <li key={name}>
            <button
              type="button"
              className="timeline-point"
              aria-expanded={isOpen && picked === name}
              aria-invalid={errors[name] ? true : undefined}
              aria-describedby={errors[name] ? `timeline-${name}-error` : undefined}
              onClick={(event) => pick(i, event.currentTarget)}
            >
              <span className="timeline-dot" />
              <span>{t(title)}</span>
              <strong>{dates[i] ? short.format(new Date(dates[i])) : t('Choose a date')}</strong>
              {time && dates[i] && <span className="timeline-time">{values[name].slice(11, 16)}</span>}
            </button>
            {errors[name] && (
              <p className="field-error" id={`timeline-${name}-error`}>
                {errors[name]}
              </p>
            )}
          </li>
        ))}
      </ol>
      {open && close > open && interview > close && (
        <p className="timeline-summary">
          {t('Open for {duration}, then {gap} until interviews.', {
            duration: days(daysBetween(open, close) + 1),
            gap: days(daysBetween(close, interview)),
          })}
        </p>
      )}
      <div className="timeline-panel" popover="auto" ref={panel} onToggle={place}>
        {locked ? (
          <p className="timeline-summary">{interviewLock}</p>
        ) : (
          <fieldset className="timeline-editor" disabled={disabled}>
            <legend className="visually-hidden">{t(point.label)}</legend>
            {point.time ? (
              <DateTimeField
                key={picked}
                id={`timeline-${picked}`}
                label={t(point.label)}
                value={values[picked]}
                defaultTime={point.time}
                onChange={change}
              />
            ) : (
              <div className="field">
                <label htmlFor="timeline-interviewDate">{t('Interview date')}</label>
                <input
                  id="timeline-interviewDate"
                  type="date"
                  min={min}
                  value={interview}
                  onChange={(event) => change(event.target.value)}
                />
              </div>
            )}
            <Month
              month={month}
              dates={dates}
              min={min}
              onMove={(by) => setMonth(shiftMonth(month, by))}
              onPick={choose}
            />
          </fieldset>
        )}
      </div>
    </div>
  )
}

function Month({ month, dates: [open, close, interview], min, onMove, onPick }) {
  const first = `${month}-01`
  const blanks = (new Date(first).getUTCDay() + 6) % 7 // weeks start on Monday
  const kind = (date) =>
    date === open ? 'is-open' : date === close ? 'is-close' : date === interview ? 'is-interview' : ''
  return (
    <div className="timeline-month">
      <div className="timeline-month-bar">
        <button type="button" tabIndex={-1} aria-label={t('Previous month')} onClick={() => onMove(-1)}>
          ‹
        </button>
        <strong>{monthName.format(new Date(first))}</strong>
        <button type="button" tabIndex={-1} aria-label={t('Next month')} onClick={() => onMove(1)}>
          ›
        </button>
      </div>
      <div className="timeline-days">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((name) => (
          <span key={name}>{t(name)}</span>
        ))}
        {Array.from({ length: daysBetween(first, `${shiftMonth(month, 1)}-01`) }, (_, i) => {
          const date = addDays(first, i)
          return (
            <button
              key={date}
              type="button"
              tabIndex={-1}
              className={`${kind(date)}${date >= open && date <= close ? ' in-range' : ''}`}
              style={i ? undefined : { gridColumnStart: blanks + 1 }}
              disabled={date < min}
              aria-label={short.format(new Date(date))}
              onClick={() => onPick(date)}
            >
              <span>{i + 1}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
