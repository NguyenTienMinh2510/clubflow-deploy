import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { t } from '../lib/i18n.js'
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

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8a10.1 10.1 0 0 1-4.4 6.6v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.1z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.9-12.3-9H4.3v5.7A22 22 0 0 0 24 46z"
      />
      <path fill="#FBBC05" d="M11.7 28.2a13.2 13.2 0 0 1 0-8.4v-5.7H4.3a22 22 0 0 0 0 19.8z" />
      <path
        fill="#EA4335"
        d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3A21.9 21.9 0 0 0 4.3 14.1l7.4 5.7c1.8-5.2 6.6-9 12.3-9z"
      />
    </svg>
  )
}

export default function GoogleButton({ mode = 'sign-in', onCredential, disabled = false }) {
  const [status, setStatus] = useState('loading') // loading | disabled | ready | error
  const [clientId, setClientId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [asked, setAsked] = useState(false) // pressed while the server has no Google client ID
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

  return (
    <div className="google-block">
      <div className="google-divider" aria-hidden="true">
        <span>{t('or')}</span>
      </div>

      {status === 'disabled' && (
        <>
          <button className="btn google-placeholder" type="button" onClick={() => setAsked(true)}>
            <GoogleMark />
            {mode === 'sign-up' ? t('Sign up with Google') : t('Sign in with Google')}
          </button>
          <div role="status">
            {asked && (
              <p className="google-note">{t('Google is not connected yet. Use an e-mail and password instead.')}</p>
            )}
          </div>
        </>
      )}

      {status === 'loading' && (
        <p className="google-status muted" role="status">
          {mode === 'sign-up' ? t('Loading Google sign-up…') : t('Loading Google sign-in…')}
        </p>
      )}

      {status === 'error' && (
        <div className="google-error" role="alert">
          <p>{t(errorMessage)}</p>
          <button className="btn" type="button" onClick={() => setAttempt((n) => n + 1)}>
            {t('Retry')}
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
