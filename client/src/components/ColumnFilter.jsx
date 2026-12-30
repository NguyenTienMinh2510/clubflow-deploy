import { useId, useRef, useLayoutEffect, useState } from 'react'
import { t } from '../lib/i18n.js'
import './ColumnFilter.css'

export default function ColumnFilter({
  label,
  title = label,
  active,
  disabled,
  children,
  options,
  value,
  onChange,
  error,
}) {
  const id = useId()
  const trigger = useRef(null)
  const panel = useRef(null)

  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    if (!open) return
    const box = panel.current
    const button = trigger.current
    function place() {
      const rect = button.getBoundingClientRect()
      box.style.left =
        Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - box.offsetWidth - 8)) + 'px'
      const below = rect.bottom + 4
      const above = rect.top - box.offsetHeight - 4
      box.style.top = Math.max(8, below + box.offsetHeight <= innerHeight - 8 ? below : above) + 'px'
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(box)
    window.addEventListener('resize', place)
    document.addEventListener('scroll', place, true)
    const control = box.querySelector('input[type="search"], input:checked') ?? box.querySelector('input')
    control?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('resize', place)
      document.removeEventListener('scroll', place, true)
      observer.disconnect()
      if (document.activeElement === document.body) button.focus({ preventScroll: true })
    }
  }, [open])
  return (
    <div className="column-heading">
      {title}
      <button
        ref={trigger}
        type="button"
        className="column-trigger"
        data-active={Boolean(active)}
        disabled={disabled}
        popoverTarget={id}
        aria-label={t(active ? 'Filter by {column}, on' : 'Filter by {column}', { column: label })}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          aria-hidden="true"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          fill={active ? 'currentColor' : 'none'}
        >
          <path d="M3 4h18l-7 8v6l-4 3v-9z" />
        </svg>
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        className="column-panel"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            // Search inputs otherwise consume Escape to erase the query.
            event.preventDefault()
            event.currentTarget.hidePopover()
          }
        }}
        onToggle={(event) => setOpen(event.newState === 'open')}
        role="group"
        aria-label={label}
      >
        {children}
        {options &&
          options.map(([key, text]) => (
            <label key={key}>
              <input
                type="radio"
                name={id}
                checked={key === value}
                disabled={disabled}
                onChange={() => onChange(key)}
                onClick={(event) => {
                  // detail 0: an arrow key moved the choice, so the panel stays for the next one
                  if (event.detail) panel.current.hidePopover()
                }}
              />
              {text}
            </label>
          ))}
        {error && (
          <span role="alert" className="field-error">
            {error}
          </span>
        )}
      </div>
    </div>
  )
}

export function FilterSummary({ children, filters, onRemove, onClear, disabled }) {
  const applied = filters.filter(([, , value]) => value)
  return (
    <div className="filter-summary">
      <span role="status">{children}</span>
      {applied.map(([key, label, value]) => (
        <button
          key={key}
          type="button"
          disabled={disabled}
          aria-label={t('Remove filter {filter}', { filter: `${label}: ${value}` })}
          onClick={() => onRemove(key)}
        >
          {label}: {value} ×
        </button>
      ))}
      {applied.length > 0 && (
        <button type="button" className="filter-clear" disabled={disabled} onClick={onClear}>
          {t('Clear filters')}
        </button>
      )}
    </div>
  )
}
