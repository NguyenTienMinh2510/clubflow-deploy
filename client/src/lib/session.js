// The saved session (token + user) in localStorage. auth.jsx writes it; api.js reads it to tell
// whether a 401 answers the token still in use.
export const KEY = 'clubflow.auth'

export function storedSession() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY))
    return value?.token && value?.user ? value : null
  } catch {
    return null
  }
}
