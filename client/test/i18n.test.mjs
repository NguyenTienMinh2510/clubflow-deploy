import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { fromServer, setLanguage, t } from '../src/lib/i18n.js'
import { vi } from '../src/locales/vi/index.js'

const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

globalThis.document ??= { documentElement: {} }

test('every sentence passed to t() has a Vietnamese translation', () => {
  const missing = []
  for (const file of globSync('src/**/*.{js,jsx}', { cwd: new URL('..', import.meta.url) })) {
    if (file.includes('i18n.js')) continue
    const code = readFileSync(new URL(`../${file.replaceAll('\\', '/')}`, import.meta.url), 'utf8')
    for (const [, quote, text] of code.matchAll(/\bt\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      const key = quote === '`' ? text : text.replaceAll(/\\(['"])/g, '$1')
      if (!vi[key]) missing.push(`${file}: ${key}`)
    }
  }
  assert.deepEqual(missing, [])
})

test('a translation keeps the placeholders of its sentence', () => {
  for (const [english, vietnamese] of Object.entries(vi)) assert.deepEqual(names(vietnamese), names(english), english)
})

test('the language changes the text and fills in the values', () => {
  setLanguage('en')
  assert.equal(t('Welcome, {name}', { name: 'An' }), 'Welcome, An')
  setLanguage('vi')
  assert.equal(t('Welcome, {name}', { name: 'An' }), 'Chào An')
  assert.equal(fromServer('A sentence nobody translated.'), 'A sentence nobody translated.')
  setLanguage('en')
})
