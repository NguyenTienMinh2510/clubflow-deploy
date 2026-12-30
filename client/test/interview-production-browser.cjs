// Runs the registered production build with the original mock; no route or seed adapter.
// PLAYWRIGHT_MODULE may point to an existing Playwright installation. Uses ports 3001/4201.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const { spawn, spawnSync } = require('node:child_process')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const which = 's6',
  root = path.resolve(__dirname, '../..')
const out = path.resolve(root, process.env.TEST_EVIDENCE_DIR || 'client/test-results/completion-' + which)
fs.mkdirSync(out, { recursive: true })
const children = [],
  results = [],
  errors = []
let mock, browser
const base = 'http://127.0.0.1:3001',
  origin = 'http://127.0.0.1:4201'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
function start(args, cwd, env = {}) {
  const p = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, windowsHide: true })
  let log = ''
  p.stdout.on('data', (x) => (log += x))
  p.stderr.on('data', (x) => (log += x))
  p.log = () => log
  children.push(p)
  return p
}
async function stop(p) {
  if (p && p.exitCode === null) {
    const done = new Promise((r) => p.once('exit', r))
    p.kill()
    await done
  }
}
async function ready(url) {
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(url)
      return
    } catch {}
    await sleep(100)
  }
  throw Error('Unavailable ' + url)
}
async function startMock(mode = 'normal') {
  mock = start(['mock/server.mjs'], root, { PORT: '3001', MOCK_MODE: mode })
  await ready(base + '/api/campaigns')
}
async function endMock(label) {
  await stop(mock)
  fs.writeFileSync(path.join(out, label + '-requests.log'), mock.log())
}
async function call(endpoint, { method = 'GET', body, user = 'u-exec', expected = 200 } = {}) {
  const r = await fetch(base + '/api/' + endpoint, {
    method,
    headers: { Authorization: 'Bearer token-' + user, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await r.json()
  assert.equal(r.status, expected, JSON.stringify(data))
  return data
}
async function pageFor(user = 'exec', route = '/executive') {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(origin + route)
  await p.getByLabel('E-mail', { exact: true }).fill(user + '@clubflow.test')
  await p.getByLabel('Password', { exact: true }).fill((user === 'studentA' ? 'studenta' : user) + '-demo')
  await p.getByRole('button', { name: 'Sign in', exact: true }).click()
  await p.waitForURL(origin + route)
  return p
}
async function check(name, fn) {
  console.log('RUN ' + name)
  try {
    await fn()
    results.push({ name, status: 'PASS' })
    console.log('PASS ' + name)
  } catch (e) {
    results.push({ name, status: 'FAIL', error: e.message })
    throw e
  }
}
async function layout(p, label) {
  for (const width of [360, 768, 1280]) {
    await p.setViewportSize({ width, height: 1000 })
    await p.reload()
    await p.waitForLoadState('networkidle')
    assert.equal(await p.locator('h1').count(), 1)
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'page overflow ' + label + ' ' + width,
    )
    await p.screenshot({ path: path.join(out, label + '-' + width + '.png'), fullPage: true })
  }
}
async function prepare() {
  const { setup } = await call('executive/campaigns/sab-2026/interview-setup')
  setup.assignments.find((x) => x.interviewerId === 'u-int-events').availability[0].end = '2026-11-07T11:20:00+07:00'
  const { interviewDate, interviewWindows, slotMinutes, roomIds, assignments } = setup
  await call('executive/campaigns/sab-2026/interview-setup', {
    method: 'PUT',
    body: { interviewDate, interviewWindows, slotMinutes, roomIds, assignments },
  })
  await call('applications/A12/screening', { method: 'PATCH', body: { status: 'shortlisted' } })
  await call('executive/campaigns/sab-2026/close-applications', { method: 'POST' })
  await call('campaigns/sab-2026/schedule/generate', {
    method: 'POST',
    body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 },
    expected: 201,
  })
}
const scenario = async ({ assert, pageFor, prepare, call, check, layout, origin }) => {
  await prepare()
  await call('campaigns/sab-2026/schedule/confirm', { method: 'POST' })
  const page = await pageFor('int-content', '/interviewer/interviews/I-A01')
  await check('registered C10 direct detail/list reload at all required widths', async () => {
    await page.getByLabel('Written assessment (required)', { exact: true }).waitFor()
    await layout(page, 'c10-detail')
    await page.goto(origin + '/interviewer/interviews')
    await layout(page, 'c10-list')
  })
  await check('invalid numeric input blocks POST; correcting or truly blank scores remain optional', async () => {
    await page.goto(origin + '/interviewer/interviews/I-A03')
    const comment = page.getByLabel('Written assessment (required)', { exact: true })
    const submit = page.getByRole('button', { name: 'Submit Assessment', exact: true })
    await comment.fill('Assessment retained while correcting optional scores.')
    let posts = 0
    const record = (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/interviews/I-A03/assessment')) posts++
    }
    page.on('request', record)
    for (const metric of ['Fit', 'Communication', 'Motivation']) {
      const input = page.getByLabel(metric, { exact: true })
      await input.fill('')
      await input.pressSequentially('1e')
      assert.deepEqual(await input.evaluate((el) => ({ value: el.value, badInput: el.validity.badInput })), {
        value: '',
        badInput: true,
      })
      await submit.click()
      assert.equal(await input.getAttribute('aria-invalid'), 'true')
      const errorId = await input.getAttribute('aria-describedby')
      assert.equal(
        await page.locator('[id="' + errorId + '"]').innerText(),
        'Choose a whole number from 1 to 5, or leave blank.',
      )
      assert.equal(await comment.inputValue(), 'Assessment retained while correcting optional scores.')
      assert.equal(posts, 0)
      await input.fill('3')
      assert.equal(await input.getAttribute('aria-invalid'), 'false')
      await input.fill('')
    }
    assert.equal((await call('interviews/I-A03/assessment', { user: 'u-int-content' })).assessment, null)
    await submit.click()
    await page.getByText('Assessment submitted', { exact: true }).waitFor()
    assert.equal(posts, 1)
    const saved = (await call('interviews/I-A03/assessment', { user: 'u-int-content' })).assessment
    assert.deepEqual(saved.scores, { fit: null, communication: null, motivation: null })
    page.off('request', record)
  })
  for (const [id, status, body] of [
    ['I-A01', 502, '{"error":{"code":"BAD_GATEWAY","message":"Response lost after save."}}'],
    ['I-A07', 201, '{"assessment":'],
  ]) {
    await check('saved POST response ' + status + ' ' + id + ' reconciles before any second POST', async () => {
      await page.goto(origin + '/interviewer/interviews/' + id)
      const comment = page.getByLabel('Written assessment (required)', { exact: true })
      await comment.fill('Saved once despite response failure ' + id)
      let posts = 0,
        reads = 0
      await page.route('**/api/interviews/' + id + '/assessment', async (route) => {
        if (route.request().method() === 'POST') {
          posts++
          const response = await route.fetch()
          assert.equal(response.status(), 201)
          await route.fulfill({ status, contentType: 'application/json', body })
        } else {
          reads++
          await route.continue()
        }
      })
      await page.getByRole('button', { name: 'Submit Assessment', exact: true }).click()
      await page.getByText('Assessment submitted', { exact: true }).waitFor({ timeout: 5000 })
      assert.equal(posts, 1)
      assert.equal(reads, 1)
      assert.equal(
        (await call('interviews/' + id + '/assessment', { user: 'u-int-content' })).assessment.comment,
        'Saved once despite response failure ' + id,
      )
      await page.unroute('**/api/interviews/' + id + '/assessment')
    })
  }
  await page.context().close()
}

async function main() {
  const build = spawnSync(process.execPath, [path.join(root, 'client/node_modules/vite/bin/vite.js'), 'build'], {
    cwd: path.join(root, 'client'),
    encoding: 'utf8',
    windowsHide: true,
  })
  fs.writeFileSync(path.join(out, 'build.txt'), build.stdout + build.stderr)
  assert.equal(build.status, 0, 'build')
  start(
    [
      path.join(root, 'client/node_modules/vite/bin/vite.js'),
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      '4201',
      '--strictPort',
    ],
    path.join(root, 'client'),
  )
  await ready(origin)
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-gpu'] })
  await startMock()
  await scenario({
    fs,
    path,
    assert,
    root,
    out,
    base,
    origin,
    browser,
    call,
    pageFor,
    check,
    layout,
    prepare,
    startMock,
    endMock,
    sleep,
  })

  await endMock('normal')
  await startMock()
  const modePage = await pageFor('int-content', '/interviewer')
  await endMock('mode-login')
  for (const mode of ['slow', 'error', 'empty']) {
    await startMock(mode)
    await check(mode + ' production list state and Retry', async () => {
      await modePage.goto(origin + '/interviewer/interviews')
      if (mode === 'slow') {
        await modePage.getByText('Loading your assigned interviews…', { exact: true }).waitFor()
        await modePage
          .getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true })
          .waitFor({ timeout: 20000 })
      }
      if (mode === 'empty') {
        await modePage.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
        assert.equal(await modePage.locator('.interview-list li').count(), 0)
      }
      if (mode === 'error') {
        await modePage.getByRole('button', { name: 'Retry', exact: true }).waitFor()
        await modePage.evaluate(() => (window.regressionNoReload = 1))
        await endMock('error')
        await startMock()
        await modePage.getByRole('button', { name: 'Retry', exact: true }).click()
        await modePage.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
        assert.equal(await modePage.evaluate(() => window.regressionNoReload), 1)
      }
    })
    await endMock(mode === 'error' ? 'retry-normal' : mode)
  }
  await modePage.context().close()
  await startMock()
  await check('fresh original contract traversal', async () => {
    const r = spawnSync(process.execPath, ['tools/contract-check.mjs', '--base', base], {
      cwd: root,
      encoding: 'utf8',
      windowsHide: true,
    })
    fs.writeFileSync(path.join(out, 'contracts.txt'), r.stdout + r.stderr)
    assert.equal(r.status, 0)
    assert(r.stdout.includes('146/146'))
  })
  await endMock('contracts')
  assert.deepEqual(errors, [])
  console.log(JSON.stringify(results))
}
main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(async () => {
    fs.writeFileSync(path.join(out, 'checks.json'), JSON.stringify({ which, results, errors }, null, 2))
    if (browser) await browser.close()
    for (const p of children) await stop(p)
  })
