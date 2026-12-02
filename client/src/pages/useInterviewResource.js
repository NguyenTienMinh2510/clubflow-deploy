import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

// Each retry replaces only its resource; abort and identity checks reject stale reads.
export function useInterviewResource(path) {
  const { token } = useAuth()
  const [version, setVersion] = useState(0)
  const [state, setState] = useState({})
  const key = `${token}:${path}:${version}`
  useEffect(() => {
    const controller = new AbortController()
    api(path, { token, signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setState({ key, data })
      },
      (error) => {
        if (!controller.signal.aborted) setState({ key, error })
      },
    )
    return () => controller.abort()
  }, [path, token, key])
  return {
    ...(state.key === key ? state : {}),
    loading: state.key !== key,
    reload: () => setVersion((value) => value + 1),
  }
}
