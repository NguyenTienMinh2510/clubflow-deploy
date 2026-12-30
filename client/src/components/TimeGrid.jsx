import { t } from '../lib/i18n.js'
// Pick times of one day on an hour-by-hour grid: click a time, drag with the mouse over several,
// or click the hour for the whole row. The parent turns onSet(cells, on) into its own ranges.
import { useEffect, useRef, useState } from 'react'
import { hourRows, mergeRanges, overlaps } from '../lib/timeRanges.js'
import SelectControl from './SelectControl.jsx'
import './TimeGrid.css'

const time = (value) => value.slice(11, 16)

export default function TimeGrid({
  id,
  label,
  date,
  step,
  ranges,
  onSet,
  errors = [],
  compactHours = false,
  onlyHours,
}) {
  const [expanded, setExpanded] = useState(false)
  const [from, setFrom] = useState('09:00')
  const [to, setTo] = useState('11:00')
  const painting = useRef(null) // true: adding, false: removing, null: not dragging
  const handled = useRef(false) // this mouse press already changed the cell, so its click must not
  useEffect(() => {
    const stop = () => {
      painting.current = null
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('blur', stop)
    }
  }, [])

  if (!date) return <p>{t('Choose the interview date first.')}</p>
  if (onlyHours && !onlyHours.length) return <p>{t('Add offered windows first.')}</p>
  const merged = mergeRanges(ranges)
  const rows = onlyHours
    ? hourRows(date, step, ranges, { only: onlyHours })
    : hourRows(date, step, ranges, compactHours && !expanded ? { from: 8, to: 18 } : { from: 7, to: 21 })
  const isOn = (c) => merged.some((r) => r.start <= c.start && c.end <= r.end)
  const between = (from, to) =>
    rows.flatMap((row) => row.cells).filter((c) => time(c.start) >= from && time(c.end) <= to)

  const grid = (
    <>
      <p className="time-grid-hint">{t('Click a time, drag over several, or click an hour for the whole row.')}</p>
      <div className="time-grid-rows">
        {rows.map(({ hour, cells }) => {
          const all = cells.every(isOn)
          return (
            <div className="time-grid-row" key={hour}>
              <button
                className="time-grid-hour"
                type="button"
                aria-label={all ? t('Clear the hour {hour}', { hour }) : t('Select the hour {hour}', { hour })}
                onClick={() => onSet(cells, !all)}
              >
                {hour}
              </button>
              {cells.map((cell) => {
                const on = isOn(cell)
                const partly = !on && merged.some((r) => overlaps(r, cell))
                const next = !(on || partly)
                const whole = ranges.filter(
                  (r) => r.id && overlaps(r, cell) && (r.start < cell.start || r.end > cell.end),
                )
                const baseLabel = t('{start} to {end}', { start: time(cell.start), end: time(cell.end) })
                const cellLabel = whole.length
                  ? t('{time} (clicking removes {ranges})', {
                      time: baseLabel,
                      ranges: whole.map((r) => `${time(r.start)}–${time(r.end)}`).join(', '),
                    })
                  : baseLabel
                return (
                  <button
                    key={cell.start}
                    className="time-grid-cell"
                    type="button"
                    aria-pressed={partly ? 'mixed' : on}
                    aria-label={cellLabel}
                    onPointerDown={(event) => {
                      handled.current = event.pointerType === 'mouse' && event.button === 0
                      if (!handled.current) return
                      painting.current = next
                      onSet([cell], next)
                    }}
                    onPointerEnter={(event) => {
                      if (painting.current === null) return
                      if (event.pointerType !== 'mouse' || !(event.buttons & 1)) {
                        painting.current = null
                        return
                      }
                      onSet([cell], painting.current)
                    }}
                    onClick={(event) => {
                      // detail 0: keyboard or assistive technology
                      if (event.detail && handled.current) return
                      onSet([cell], next)
                    }}
                  >
                    {time(cell.start)}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
      {compactHours && (
        <div className="btn-row">
          <button className="btn" type="button" onClick={() => setExpanded((v) => !v)}>
            {expanded ? t('Hide earlier and later hours') : t('Show earlier and later hours')}
          </button>
        </div>
      )}
    </>
  )
  const cells = hourRows(date, step, ranges).flatMap((row) => row.cells)
  const starts = cells.map((c) => time(c.start))
  const ends = cells.map((c) => time(c.end)).filter((end) => end > from)
  const lastEnd = ends.includes(to) ? to : ends[0]

  return (
    <div
      id={id}
      className="time-grid"
      role="group"
      aria-label={label}
      tabIndex={errors.length ? -1 : undefined}
      aria-invalid={errors.length ? true : undefined}
      aria-describedby={errors.length ? `${id}-error` : undefined}
    >
      <div className="btn-row">
        {!onlyHours && (
          <>
            <button className="btn" type="button" onClick={() => onSet(between('08:00', '12:00'), true)}>
              {t('Morning 08:00–12:00')}
            </button>
            <button className="btn" type="button" onClick={() => onSet(between('13:00', '17:00'), true)}>
              {t('Afternoon 13:00–17:00')}
            </button>
          </>
        )}
        <button
          className="btn btn-end"
          type="button"
          disabled={!ranges.length}
          onClick={() => onSet([{ start: `${date}T00:00:00`, end: `${date}T23:59:59` }], false)}
        >
          {t('Clear all')}
        </button>
      </div>
      {!onlyHours && (
        <div className="time-range">
          {[
            ['From', starts.includes(from) ? from : starts[0], starts, setFrom],
            ['To', lastEnd, ends, setTo],
          ].map(([name, value, options, set]) => (
            <div className="field" key={name}>
              <label htmlFor={`${id}-${name}`}>{t(name)}</label>
              <SelectControl id={`${id}-${name}`} value={value} onChange={(event) => set(event.target.value)}>
                {options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </SelectControl>
            </div>
          ))}
          <button
            className="btn"
            type="button"
            onClick={() =>
              onSet(
                cells.filter((c) => time(c.start) >= from && time(c.end) <= lastEnd),
                true,
              )
            }
          >
            {t('Add time')}
          </button>
        </div>
      )}
      {merged.length > 0 && (
        <ul className="time-chips">
          {merged.map((range) => {
            const text = `${time(range.start)}–${time(range.end)}`
            return (
              <li key={range.start}>
                <button
                  type="button"
                  aria-label={t('Remove {time}', { time: text })}
                  onClick={() => onSet([range], false)}
                >
                  {text} <span aria-hidden="true">×</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {onlyHours ? (
        grid
      ) : (
        <details>
          <summary>{t('Pick single times')}</summary>
          <div className="time-grid">{grid}</div>
        </details>
      )}
      <p role="status" className={merged.length ? 'visually-hidden' : undefined}>
        {merged.length
          ? t('Selected: {times}', { times: merged.map((r) => `${time(r.start)}–${time(r.end)}`).join(', ') })
          : t('No time selected.')}
      </p>
      {errors.length > 0 && (
        <div id={`${id}-error`}>
          {[...new Set(errors)].map((message) => (
            <p className="field-error" key={message}>
              {message}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
