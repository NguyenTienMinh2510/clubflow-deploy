// Open the calendar from anywhere in the field, not only from its small icon.
export function openCalendar(event) {
  const input = event.currentTarget
  if (input.readOnly || input.disabled) return
  try {
    input.showPicker()
  } catch {
    // Older browsers: the field still accepts typing and its own icon
  }
}
