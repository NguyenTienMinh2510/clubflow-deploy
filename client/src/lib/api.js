// The one way the app talks to the API (docs/api/README.md).
// Relative /api paths only; adds the Bearer token; turns every error answer
// into an ApiError with the contract's { code, message, fields }.

import { fromServer } from './i18n.js'
import { storedSession } from './session.js'

// AuthProvider sets this. A 401 on a request that carried the token still in use means the session
// ended (expired, or signed with an old secret): sign out and show the server's reason on sign-in.
// A late 401 for an older token (the user signed in again meanwhile) must not end the new session.
let onSessionEnded = () => {}
export const setSessionEndedHandler = (handler) => {
  onSessionEnded = handler
}

export class ApiError extends Error {
  constructor(status, code, message, fields = {}) {
    super(fromServer(message))
    this.original = message // the API's English sentence, for code that has to compare it
    this.status = status // 0 when the server could not be reached
    this.code = code
    this.fields = Object.fromEntries(Object.entries(fields).map(([name, text]) => [name, fromServer(text)])) // per-field messages on 400 VALIDATION_ERROR
  }
}

/**
 * @param {string} path      e.g. '/api/applications?status=shortlisted'
 * @param {object} [options]
 * @param {string} [options.method]  GET by default
 * @param {object|FormData} [options.body]  JSON object, or FormData for uploads
 * @param {string} [options.token]   from useAuth()
 * @param {AbortSignal} [options.signal]
 * @returns the parsed JSON answer, or a Blob for non-JSON answers (CSV, PDF)
 */
export async function api(path, { method = 'GET', body, token, signal } = {}) {
  if (!path.startsWith('/api/')) throw new Error(`api(): use a relative /api path, got "${path}"`)

  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let payload
  if (body instanceof FormData) {
    payload = body // the browser sets the multipart boundary
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(path, { method, headers, body: payload, signal })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(0, 'NETWORK_ERROR', 'The server could not be reached.')
  }

  const isJson = (res.headers.get('Content-Type') || '').includes('application/json')
  const data = isJson ? await res.json() : res.status === 204 ? null : await res.blob()
  if (!res.ok) {
    const e = (isJson && data?.error) || {}
    if (res.status === 401 && token && token === storedSession()?.token)
      onSessionEnded(fromServer(e.message) || fromServer('Your session has ended. Sign in again.'))
    throw new ApiError(res.status, e.code || 'SERVER_ERROR', e.message || `Request failed (${res.status}).`, e.fields)
  }
  return data
}
