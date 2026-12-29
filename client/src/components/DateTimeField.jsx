// A date from the browser's calendar and a time from a half-hour list.
// The value is a local ISO string ('2026-11-20T23:59:00'), or '' until a date is chosen.
import { useState } from 'react'
import { openCalendar } from '../lib/openCalendar.js'
import SelectControl from './SelectControl.jsx'
import './DateTimeField.css'

const HALF_HOURS = Array.from(
  { length: 48 },
  (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}:00`,
)

export default function DateTimeField({ id, label, value, error, defaultTime = '00:00:00', onChange }) {
  const [time, setTime] = useState(value.slice(11) || defaultTime)
  const date = value.slice(0, 10)
  const shown = value ? value.slice(11) : time
  const options = [...new Set([...HALF_HOURS, '23:59:00', shown])].sort()
  const errorId = error ? `${id}-error` : undefined
  return (
    <fieldset className="date-time">
      <legend>{label}</legend>
      <div className="date-time-inputs">
        <div className="field">
          <label htmlFor={id}>
            <span className="visually-hidden">{label}: </span>Date
          </label>
          <input
            id={id}
            type="date"
            value={date}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            onClick={openCalendar}
            onChange={(event) => onChange(event.target.value ? `${event.target.value}T${shown}` : '')}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-time`}>
            <span className="visually-hidden">{label}: </span>Time
          </label>
          <SelectControl
            id={`${id}-time`}
            value={shown}
            onChange={(event) => {
              setTime(event.target.value)
              if (date) onChange(`${date}T${event.target.value}`)
            }}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option.endsWith(':00') ? option.slice(0, 5) : option}
              </option>
            ))}
          </SelectControl>
        </div>
      </div>
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  )
}
