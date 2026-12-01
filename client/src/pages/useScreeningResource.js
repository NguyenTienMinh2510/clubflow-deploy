import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

// Key each answer to its request. A previous page/filter/detail must never render
// as the current one while a new effect is starting or an aborted reply settles.
export function useScreeningResource(path) {
  const { token } = useAuth()
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({})
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api(path, { token, signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setState({ path, token, attempt, data })
      },
      (error) => {
        if (!controller.signal.aborted) setState({ path, token, attempt, error })
      },
    )
    return () => controller.abort()
  }, [path, token, attempt])
  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const setData = (data) => setState({ path, token, attempt, data })
  const current = path === state.path && token === state.token && attempt === state.attempt
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: Boolean(path) && !current,
    reload,
    setData,
  }
}
