// Time ranges on one day, as local ISO strings: { start: '2026-11-07T09:00:00', end: '2026-11-07T09:20:00' }.
// Strings of one format compare in time order, so no Date is needed.
const two = (n) => String(n).padStart(2, '0')
const at = (date, minutes) => `${date}T${two(Math.floor(minutes / 60))}:${two(minutes % 60)}:00`
export const overlaps = (a, b) => a.start < b.end && b.start < a.end

export function mergeRanges(ranges) {
  const merged = []
  for (const { start, end } of [...ranges].sort((a, b) => (a.start < b.start ? -1 : 1))) {
    const last = merged.at(-1)
    if (last && start <= last.end) last.end = end > last.end ? end : last.end
    else merged.push({ start, end })
  }
  return merged
}

export function subtractRange(ranges, cut) {
  return ranges.flatMap((r) =>
    overlaps(r, cut)
      ? [
          { start: r.start, end: cut.start },
          { start: cut.end, end: r.end },
        ].filter((part) => part.start < part.end)
      : [r],
  )
}

// One row per hour, 07:00–21:00, wider when a saved range lies outside; a cell never reaches 24:00.
export function hourRows(date, step, ranges) {
  const valid = ranges.filter((r) => r.start && r.end)
  const from = Math.min(7, ...valid.map((r) => Number(r.start.slice(11, 13))))
  const to = Math.max(21, ...valid.map((r) => Number(r.end.slice(11, 13)) + (r.end.slice(14, 16) === '00' ? 0 : 1)))
  const rows = []
  for (let hour = from; hour < to; hour++) {
    const cells = []
    for (let m = hour * 60; m < (hour + 1) * 60 && m + step < 24 * 60; m += step)
      cells.push({ start: at(date, m), end: at(date, m + step) })
    rows.push({ hour: `${two(hour)}:00`, cells })
  }
  return rows
}

const newWindow = (cell) => ({ id: `w-${crypto.randomUUID()}`, ...cell })

// Offered windows: one record per cell. Windows that stay keep their IDs.
export function setWindows(windows, cells, on) {
  return on
    ? [...windows, ...cells.filter((c) => !windows.some((w) => overlaps(w, c))).map(newWindow)].sort((a, b) =>
        a.start < b.start ? -1 : 1,
      )
    : windows.filter((w) => !cells.some((c) => overlaps(w, c)))
}

// Availability: neighbouring cells join into one range.
export function setAvailability(ranges, cells, on) {
  return on ? mergeRanges([...ranges, ...cells]) : cells.reduce(subtractRange, ranges)
}

const toMinutes = (iso) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))

// The same times cut into windows of another length from each merged range's start; a shorter remainder is dropped.
export function resizeWindows(windows, step) {
  const result = []
  for (const r of mergeRanges(windows)) {
    const date = r.start.slice(0, 10)
    const end = toMinutes(r.end)
    for (let m = toMinutes(r.start); m + step <= end && m + step < 24 * 60; m += step) {
      result.push(newWindow({ start: at(date, m), end: at(date, m + step) }))
    }
  }
  return result
}

export const moveToDate = (ranges, date) =>
  ranges.map((r) => ({ ...r, start: date + r.start.slice(10), end: date + r.end.slice(10) }))
