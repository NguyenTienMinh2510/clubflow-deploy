// M-7 (#121), review of #151: a 401 ends the session only when it answers the token still in use.
import test from 'node:test'
import assert from 'node:assert/strict'
import { api, setSessionEndedHandler } from '../src/lib/api.js'

const store = new Map()
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
const signedInAs = (token) =>
  localStorage.setItem('clubflow.auth', JSON.stringify({ token, user: { id: 'u-exec', role: 'executive' } }))

globalThis.fetch = async () =>
  new Response(
    JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'Your session is not valid. Sign in again.' } }),
    {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    },
  )

const ended = []
setSessionEndedHandler((reason) => ended.push(reason))

test('a 401 on the current token ends the session with the server reason', async () => {
  ended.length = 0
  signedInAs('token-now')
  await assert.rejects(api('/api/auth/me', { token: 'token-now' }), { status: 401 })
  assert.deepEqual(ended, ['Your session is not valid. Sign in again.'])
})

test('a late 401 for an old token leaves the newer session alone', async () => {
  ended.length = 0
  signedInAs('token-new') // signed in again while the old request was on its way
  await assert.rejects(api('/api/campaigns', { token: 'token-old' }), { status: 401 })
  assert.deepEqual(ended, [])
})

test('a 401 without a token (wrong password at sign-in) ends nothing', async () => {
  ended.length = 0
  signedInAs('token-now')
  await assert.rejects(api('/api/auth/login', { method: 'POST', body: {} }), { status: 401 })
  assert.deepEqual(ended, [])
})
