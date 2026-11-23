// Load one thing from the API for a screen: one request, the old one aborted when the path changes,
// reload() for Retry and after actions, never a page reload.
//   const { data, error, loading, reload, setData } = useApi('/api/campaigns/sab-2026/schedule')
// Pass null as the path to wait (for example until a search box settles).
import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'
import { useAuth } from './auth.jsx'

export function useApi(path) {
  const { token } = useAuth()
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    setState((s) => ({ ...s, error: null, loading: true }))
    api(path, { token, signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((s) => ({ ...s, error, loading: false }))
      })
    return () => controller.abort()
  }, [path, token, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  // After an action, show the API's answer without asking again.
  const setData = useCallback((data) => setState({ data, error: null, loading: false }), [])
  return { ...state, reload, setData }
}
