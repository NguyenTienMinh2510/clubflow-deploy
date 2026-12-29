// The API takes 5 MB, but Vercel refuses request bodies over 4.5 MB before they reach it
export const MAX_CV_BYTES = 4 * 1024 * 1024
export const wordCount = (value) => (value.trim() ? value.trim().split(/\s+/u).length : 0)

export function validateApplication(values, offeredWindows) {
  const fields = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(values.email.trim())) fields.email = 'Enter a valid email address.'
  if (!values.phone.trim()) fields.phone = 'Enter your phone number.'
  if (!values.statement.trim()) fields.statement = 'Enter your motivation statement.'
  else if (wordCount(values.statement) > 300) fields.statement = 'Use at most 300 words.'
  const ids = values.windowIds
  if (
    ids.length < 3 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !offeredWindows.some((window) => window.id === id))
  ) {
    fields.windowIds = 'Choose at least three distinct offered windows.'
  }
  const file = values.cv
  if (!file || file.size === 0) fields.cv = 'Choose a nonempty PDF CV.'
  else if (file.type.toLowerCase() !== 'application/pdf' || !/\.pdf$/iu.test(file.name))
    fields.cv = 'Choose a PDF file (.pdf, application/pdf).'
  else if (file.size > MAX_CV_BYTES) fields.cv = 'Your CV must be at most 4 MB.'
  return fields
}

export async function pdfContentError(file) {
  try {
    return (await file.slice(0, 5).text()) === '%PDF-' ? '' : 'The selected file does not contain a PDF header.'
  } catch {
    return 'The selected file could not be read. Choose it again.'
  }
}
