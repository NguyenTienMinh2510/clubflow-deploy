// Runs the registered production build with the original mock; no route or seed adapter.
// PLAYWRIGHT_MODULE may point to an existing Playwright installation. Uses ports 3001/4201.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const { spawn, spawnSync } = require('node:child_process')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const which = 's5',
  root = path.resolve(__dirname, '../..')
const out = path.join(root, 'client/test-results/completion-' + which)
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
const scenario = async ({ assert, pageFor, prepare, call, check, layout }) => {
  await prepare()
  const page = await pageFor('exec', '/executive/applications?campaignId=sab-2026&applicationId=A01')
  await check('real 409 then Refresh application retains unsaved note and write lock', async () => {
    const note = page.getByLabel('Private to the Executive', { exact: true })
    await note.fill('Unsaved note retained after another session confirms.')
    await call('campaigns/sab-2026/schedule/confirm', { method: 'POST' })
    await page.getByRole('button', { name: 'Save Changes', exact: true }).click()
    await page.getByRole('button', { name: 'Refresh application', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Refresh application', exact: true }).click()
    await note.waitFor()
    assert.equal(await note.inputValue(), 'Unsaved note retained after another session confirms.')
    assert.equal(await page.getByRole('button', { name: 'Save Changes', exact: true }).isDisabled(), true)
    assert.equal(await note.getAttribute('readonly'), '')
    assert.notEqual(
      (await call('applications/A01')).application.note,
      'Unsaved note retained after another session confirms.',
    )
  })
  await check('registered C7 drawer/list reload at all required widths and C7 to C8', async () => {
    await layout(page, 'c7')
    await page.getByRole('link', { name: 'Continue to Interview Scheduling', exact: true }).click()
    await page.getByRole('heading', { name: 'Interview scheduling', exact: true }).waitFor()
  })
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
  const modePage = await pageFor('exec', '/executive')
  await endMock('mode-login')
  for (const mode of ['slow', 'error', 'empty']) {
    await startMock(mode)
    await check(mode + ' production list state and Retry', async () => {
      await modePage.goto(origin + '/executive/applications')
      if (mode === 'slow') {
        await modePage.getByText('Loading campaigns…', { exact: true }).waitFor()
        await modePage.getByRole('button', { name: 'View A01', exact: true }).waitFor({ timeout: 20000 })
      }
      if (mode === 'empty') {
        await modePage.getByRole('heading', { name: 'No published campaign', exact: true }).waitFor()
        assert.deepEqual(await modePage.locator('.screening-counts dd').allTextContents(), ['0', '0', '0', '0', '0'])
      }
      if (mode === 'error') {
        await modePage.getByRole('button', { name: 'Retry', exact: true }).waitFor()
        await modePage.evaluate(() => (window.regressionNoReload = 1))
        await endMock('error')
        await startMock()
        await modePage.getByRole('button', { name: 'Retry', exact: true }).click()
        await modePage.getByRole('button', { name: 'View A01', exact: true }).waitFor()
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
