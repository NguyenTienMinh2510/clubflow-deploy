import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import './GoogleButton.css'

const GSI_SRC = 'https://accounts.google.com/gsi/client'

let gsiPromise = null

function loadGoogleGsi() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  if (gsiPromise) return gsiPromise

  gsiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SRC}"]`)
    const script = existing || document.createElement('script')

    const onLoad = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id)
      } else {
        gsiPromise = null
        if (!existing) script.remove()
        reject(new Error('Google Sign-In did not initialize. Check your connection or content blocker.'))
      }
    }

    const onError = () => {
      gsiPromise = null
      script.remove()
      reject(new Error('Google Sign-In could not be loaded. Check your connection or content blocker.'))
    }

    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })

    if (!existing) {
      script.src = GSI_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
  })

  return gsiPromise
}

export default function GoogleButton({ mode = 'sign-in', onCredential, disabled = false }) {
  const [status, setStatus] = useState('loading') // loading | disabled | ready | error
  const [clientId, setClientId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [attempt, setAttempt] = useState(0)
  const containerRef = useRef(null)
  const onCredentialRef = useRef(onCredential)

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    async function setup() {
      setStatus('loading')
      setErrorMessage('')
      try {
        const data = await api('/api/auth/google', { signal: controller.signal })
        if (cancelled) return
        if (!data?.clientId) {
          setClientId(null)
          setStatus('disabled')
          return
        }
        setClientId(data.clientId)
        await loadGoogleGsi()
        if (cancelled) return
        setStatus('ready')
      } catch (err) {
        if (cancelled || err.name === 'AbortError') return
        setErrorMessage(err.message || 'Google Sign-In could not be loaded.')
        setStatus('error')
      }
    }

    setup()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [attempt])

  useEffect(() => {
    if (status !== 'ready' || !clientId || !containerRef.current) return
    const gsi = window.google?.accounts?.id
    if (!gsi) return

    const target = containerRef.current
    target.innerHTML = ''

    const measured = Math.floor(target.getBoundingClientRect().width)
    const width = Math.min(400, Math.max(200, measured || 280))

    gsi.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response?.credential) onCredentialRef.current?.(response.credential)
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    })

    gsi.renderButton(target, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: mode === 'sign-up' ? 'signup_with' : 'signin_with',
      shape: 'rectangular',
      width,
    })

    return () => {
      target.innerHTML = ''
    }
  }, [status, clientId, mode])

  if (status === 'disabled') {
    if (mode === 'sign-in') return null
    return (
      <div className="google-note" role="status">
        <p>Google sign-up is not switched on yet. Sign in with an existing account instead.</p>
      </div>
    )
  }

  return (
    <div className="google-block">
      {mode === 'sign-in' && (
        <div className="google-divider" aria-hidden="true">
          <span>or</span>
        </div>
      )}

      {status === 'loading' && (
        <p className="google-status muted" role="status">
          {mode === 'sign-up' ? 'Loading Google sign-up…' : 'Loading Google sign-in…'}
        </p>
      )}

      {status === 'error' && (
        <div className="google-error" role="alert">
          <p>{errorMessage}</p>
          <button className="btn" type="button" onClick={() => setAttempt((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}

      {status === 'ready' && (
        <div className="google-button-wrap" data-disabled={disabled ? 'true' : undefined}>
          <div ref={containerRef} className="google-button-host" />
        </div>
      )}
    </div>
  )
}
