// Pick times of one day on an hour-by-hour grid: click a time, drag with the mouse over several,
// or click the hour for the whole row. The parent turns onSet(cells, on) into its own ranges.
import { useEffect, useRef, useState } from 'react'
import { hourRows, mergeRanges, overlaps } from '../lib/timeRanges.js'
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

  if (!date) return <p>Choose the interview date first.</p>
  if (onlyHours && !onlyHours.length) return <p>Add offered windows first.</p>
  const merged = mergeRanges(ranges)
  const rows = onlyHours
    ? hourRows(date, step, ranges, { only: onlyHours })
    : hourRows(date, step, ranges, compactHours && !expanded ? { from: 8, to: 18 } : { from: 7, to: 21 })
  const isOn = (c) => merged.some((r) => r.start <= c.start && c.end <= r.end)
  const between = (from, to) =>
    rows.flatMap((row) => row.cells).filter((c) => time(c.start) >= from && time(c.end) <= to)

  return (
    <div className="time-grid" role="group" aria-label={label}>
      <div className="btn-row">
        {!onlyHours && (
          <>
            <button className="btn" type="button" onClick={() => onSet(between('08:00', '12:00'), true)}>
              Morning 08:00–12:00
            </button>
            <button className="btn" type="button" onClick={() => onSet(between('13:00', '17:00'), true)}>
              Afternoon 13:00–17:00
            </button>
          </>
        )}
        <button
          className="btn btn-end"
          type="button"
          disabled={!ranges.length}
          onClick={() => onSet([{ start: `${date}T00:00:00`, end: `${date}T23:59:59` }], false)}
        >
          Clear all
        </button>
      </div>
      <p className="time-grid-hint">Click a time, drag over several, or click an hour for the whole row.</p>
      <div
        id={id}
        className="time-grid-rows"
        tabIndex={errors.length ? -1 : undefined}
        aria-invalid={errors.length ? true : undefined}
        aria-describedby={errors.length ? `${id}-error` : undefined}
      >
        {rows.map(({ hour, cells }) => {
          const all = cells.every(isOn)
          return (
            <div className="time-grid-row" key={hour}>
              <button
                className="time-grid-hour"
                type="button"
                aria-label={`${all ? 'Clear' : 'Select'} the hour ${hour}`}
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
                const baseLabel = `${time(cell.start)} to ${time(cell.end)}`
                const cellLabel = whole.length
                  ? `${baseLabel} (clicking removes ${whole.map((r) => `${time(r.start)}–${time(r.end)}`).join(', ')})`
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
            {expanded ? 'Hide earlier and later hours' : 'Show earlier and later hours'}
          </button>
        </div>
      )}
      <p role="status">
        {merged.length
          ? `Selected: ${merged.map((r) => `${time(r.start)}–${time(r.end)}`).join(', ')}`
          : 'No time selected.'}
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
