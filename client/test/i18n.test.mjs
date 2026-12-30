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

test('a sentence is translated in one dictionary only, or the same way in each', async () => {
  const seen = {}
  const conflicts = []
  for (const name of ['server', 'campaign', 'review', 'public', 'common']) {
    const { default: dictionary } = await import(`../src/locales/vi/${name}.js`)
    for (const [english, vietnamese] of Object.entries(dictionary)) {
      if ((seen[english] ??= vietnamese) !== vietnamese) conflicts.push(english)
    }
  }
  assert.deepEqual(conflicts, [])
})

test('the language changes the text and fills in the values', () => {
  setLanguage('en')
  assert.equal(t('Welcome, {name}', { name: 'An' }), 'Welcome, An')
  setLanguage('vi')
  assert.equal(t('Welcome, {name}', { name: 'An' }), 'Chào An')
  assert.equal(fromServer('A sentence nobody translated.'), 'A sentence nobody translated.')
  setLanguage('en')
})

test('API sentences with names, times and problems in them are translated whole', () => {
  setLanguage('vi')
  const cases = [
    [
      'Overlaps I-A02 (A02, 09:00–09:20): same applicant Nguyễn Hoài An and same room Room A. Overlaps I-A03 (A03, 09:00–09:20): same interviewer Ngô Thanh Tâm.',
      'Trùng với I-A02 (A02, 09:00–09:20): cùng ứng viên Nguyễn Hoài An và cùng phòng Room A. Trùng với I-A03 (A03, 09:00–09:20): cùng người phỏng vấn Ngô Thanh Tâm.',
    ],
    [
      'No Event Operations interviewer is free in the windows Hoàng Thảo Vy chose (11:00–12:00).',
      'Không người phỏng vấn nào của vị trí Event Operations rảnh trong các khung giờ Hoàng Thảo Vy chọn (11:00–12:00).',
    ],
    [
      'Cannot confirm: the campaign still accepts applications; A12 (Mai Phương Thảo) is still Pending Review; A08 (Hoàng Thảo Vy) is Unassigned.',
      'Chưa xác nhận được: chiến dịch vẫn đang nhận đơn; A12 (Mai Phương Thảo) chưa được duyệt; A08 (Hoàng Thảo Vy) chưa xếp được.',
    ],
    [
      'Your result for Content Team Specialist (A01): Fail.',
      'Kết quả vị trí Content Team Specialist (A01): Không đạt.',
    ],
  ]
  for (const [english, vietnamese] of cases) assert.equal(fromServer(english), vietnamese)
  setLanguage('en')
})
