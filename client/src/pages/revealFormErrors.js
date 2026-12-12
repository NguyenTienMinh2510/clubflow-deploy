// Wait for React to render indexed field messages before opening their groups.
export function revealFormErrors(form) {
  requestAnimationFrame(() => {
    for (const group of form.querySelectorAll('details')) {
      if (group.querySelector('.field-error')) group.open = true
    }
    const first = form.querySelector('[aria-invalid="true"]')
    const target = first?.matches('fieldset') ? first.querySelector('input') : first
    target?.focus()
  })
}
