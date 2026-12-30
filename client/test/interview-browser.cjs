// Run from the repo root. PLAYWRIGHT_MODULE points to an existing installation.
// Builds an ignored candidate with the exact routing handoff; production App is untouched.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { spawn, spawnSync } = require('node:child_process')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root = path.resolve(__dirname, '../..')
const temp = path.join(root, '.playwright-mcp/s6-candidate')
const evidence = path.join(root, 'client/test-results/s6')
const base = 'http://localhost:3109'
const origin = 'http://localhost:4189'
const route = '/interviewer/interviews'
const children = [],
  results = [],
  errors = []
let browser, mock, page
fs.mkdirSync(evidence, { recursive: true })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
function start(args, cwd, env = {}) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, windowsHide: true })
  let log = ''
  child.stdout.on('data', (data) => {
    log += data
  })
  child.stderr.on('data', (data) => {
    log += data
  })
  child.log = () => log
  children.push(child)
  return child
}
async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  const done = new Promise((resolve) => child.once('exit', resolve))
  child.kill()
  await done
}
async function ready(url) {
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(url)
      return
    } catch {
      await sleep(100)
    }
  }
  throw new Error(`Unavailable: ${url}`)
}
async function check(name, work) {
  console.log(`RUN ${name}`)
  try {
    await work()
    results.push({ name, status: 'PASS' })
    console.log(`PASS ${name}`)
  } catch (error) {
    results.push({ name, status: 'FAIL', error: error.message })
    throw error
  }
}
async function call(endpoint, { user = 'u-exec', method = 'GET', body, expected = 200 } = {}) {
  const response = await fetch(base + '/api/' + endpoint, {
    method,
    headers: { Authorization: `Bearer token-${user}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const value = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : Buffer.from(await response.arrayBuffer())
  assert.equal(response.status, expected, JSON.stringify(value))
  return value
}
async function account(name = 'int-content') {
  const response = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `${name}@clubflow.test`,
      password: `${name === 'studentA' ? 'studenta' : name}-demo`,
    }),
  })
  assert.equal(response.status, 200)
  return response.json()
}
async function pageFor(name = 'int-content') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true })
  if (name)
    await context.addInitScript(
      (value) => localStorage.setItem('clubflow.auth', JSON.stringify(value)),
      await account(name),
    )
  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  return page
}
async function detail(page, id = 'I-A07') {
  await page.goto(origin + route + '/' + id)
  await page.getByRole('heading', { name: 'Interview detail and assessment', exact: true }).waitFor()
}
const comment = (page) => page.getByLabel('Written assessment (required)', { exact: true })
const submit = (page) => page.getByRole('button', { name: 'Submit Assessment', exact: true })
async function prepare({ qualified = false } = {}) {
  const { setup } = await call('executive/campaigns/sab-2026/interview-setup')
  const event = setup.assignments.find((item) => item.interviewerId === 'u-int-events')
  event.availability[0].end = '2026-11-07T11:20:00+07:00'
  if (qualified) event.positionIds.push('p-content')
  const { interviewDate, interviewWindows, slotMinutes, roomIds, assignments } = setup
  await call('executive/campaigns/sab-2026/interview-setup', {
    method: 'PUT',
    body: { interviewDate, interviewWindows, slotMinutes, roomIds, assignments },
  })
  await call('applications/A12/screening', { method: 'PATCH', body: { status: 'shortlisted' } })
  await call('executive/campaigns/sab-2026/close-applications', { method: 'POST' })
  await call('campaigns/sab-2026/schedule/generate', {
    method: 'POST',
    expected: 201,
    body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 },
  })
}
async function confirm() {
  await call('campaigns/sab-2026/schedule/confirm', { method: 'POST' })
}
async function startMock(mode = 'normal', directory = root, file = 'mock/server.mjs') {
  mock = start([file], directory, { PORT: '3109', MOCK_MODE: mode })
  await ready(base + '/api/campaigns')
}
async function endMock(label) {
  await stop(mock)
  const log = mock.log()
  fs.writeFileSync(path.join(evidence, label + '-requests.log'), log)
  console.log(
    `LOG ${label}: ${log.split('\n').filter((line) => / (200|201|400|401|403|404|409|500)\s*$/.test(line)).length} requests; ${log.split('\n').filter((line) => / 500\s*$/.test(line)).length} server errors`,
  )
}
async function main() {
  fs.mkdirSync(temp, { recursive: true })
  fs.cpSync(path.join(root, 'client'), temp, {
    recursive: true,
    filter: (source) => !['node_modules', 'dist', 'test'].includes(path.basename(source)),
  })
  if (!fs.existsSync(path.join(temp, 'node_modules')))
    fs.symlinkSync(path.join(root, 'client/node_modules'), path.join(temp, 'node_modules'), 'junction')
  const appPath = path.join(temp, 'src/App.jsx')
  let app = fs.readFileSync(appPath, 'utf8')
  app =
    "import InterviewerSchedule from './pages/InterviewerSchedule.jsx'\nimport InterviewAssessment from './pages/InterviewAssessment.jsx'\n" +
    app
  app = app.replace(
    '<Routes>',
    `<Routes>
    <Route path="${route}" element={<RequireRole roles={['interviewer']}><InterviewerSchedule /></RequireRole>} />
    <Route path="${route}/:interviewId" element={<RequireRole roles={['interviewer']}><InterviewAssessment /></RequireRole>} />`,
  )
  app = app.replace(
    "{user.role === 'executive' && <NavLink",
    `{user.role === 'interviewer' && <NavLink to="${route}">My interviews</NavLink>}\n{user.role === 'executive' && <NavLink`,
  )
  app = app.replace(
    "{role === 'executive' && <p>",
    `{role === 'interviewer' && <p><Link className="btn" to="${route}">My interviews</Link></p>}\n{role === 'executive' && <p>`,
  )
  fs.writeFileSync(appPath, app)
  fs.writeFileSync(
    path.join(temp, 'vite.config.js'),
    fs.readFileSync(path.join(root, 'client/vite.config.js'), 'utf8').replaceAll('localhost:3001', 'localhost:3109'),
  )
  const vite = path.join(root, 'client/node_modules/vite/bin/vite.js')
  const build = spawnSync(process.execPath, [vite, 'build'], { cwd: temp, encoding: 'utf8', windowsHide: true })
  fs.writeFileSync(path.join(evidence, 'candidate-build.txt'), build.stdout + build.stderr)
  assert.equal(build.status, 0, build.stderr)
  start([vite, 'preview', '--host', '127.0.0.1', '--port', '4189', '--strictPort'], temp)
  await ready(origin)
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-gpu'] })
  if (!process.env.S6_TAIL_ONLY) {
    await startMock()
    page = await pageFor(null)
    const requests = []
    page.on('request', (request) => {
      if (request.url().includes('/api/'))
        requests.push({ method: request.method(), path: new URL(request.url()).pathname })
    })
    await check('candidate: direct detail sign-in return and pre-confirmation denial', async () => {
      await page.goto(origin + route + '/I-A01')
      await page.getByLabel('E-mail', { exact: true }).fill('int-content@clubflow.test')
      await page.getByLabel('Password', { exact: true }).fill('int-content-demo')
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await page.getByRole('heading', { name: 'Interview unavailable', exact: true }).waitFor()
      assert.ok(page.url().endsWith('/I-A01'))
      await call('applications/A01/cv', { user: 'u-int-content', expected: 403 })
      await page.getByRole('link', { name: 'Back to my interviews', exact: true }).click()
      await page.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
    })
    await check('actual mock: draft assignments remain invisible until Confirmed', async () => {
      await prepare({ qualified: true })
      assert.deepEqual((await call('interviews', { user: 'u-int-content' })).interviews, [])
      for (const endpoint of ['interviews/I-A01', 'interviews/I-A01/assessment', 'applications/A01/cv'])
        await call(endpoint, { user: 'u-int-content', expected: 403 })
      await call('interviews/I-A01/assessment', {
        user: 'u-int-content',
        method: 'POST',
        body: { comment: 'Draft denied.' },
        expected: 403,
      })
      await confirm()
    })
    await check('normal: actual assignment list/detail and one read per resource', async () => {
      requests.length = 0
      await page.goto(origin + route)
      await page.getByRole('link', { name: 'View interview A01', exact: true }).waitFor()
      const assigned = (await call('interviews', { user: 'u-int-content' })).interviews
      assert.equal(await page.locator('.interview-list > li').count(), assigned.length)
      assert.ok(assigned.every((row) => row.interviewerId === 'u-int-content' && row.positionId === 'p-content'))
      assert.equal(await page.getByRole('link', { name: 'View interview A02', exact: true }).count(), 0)
      assert.equal(requests.filter((item) => item.path === '/api/interviews').length, 1)
      requests.length = 0
      await page.getByRole('link', { name: 'View interview A01', exact: true }).click()
      await comment(page).waitFor()
      assert.deepEqual(requests.map((item) => item.path).sort(), [
        '/api/interviews/I-A01',
        '/api/interviews/I-A01/assessment',
      ])
      assert.ok((await page.locator('.interview-information').first().textContent()).includes('sab-2026'))
    })
    await check(
      'actual mock: qualified but unassigned, wrong department, wrong role and missing resource',
      async () => {
        const { setup } = await call('executive/campaigns/sab-2026/interview-setup')
        assert.ok(
          setup.assignments.find((row) => row.interviewerId === 'u-int-events').positionIds.includes('p-content'),
        )
        for (const user of ['u-int-events', 'u-int-comms']) {
          for (const endpoint of ['interviews/I-A01', 'interviews/I-A01/assessment', 'applications/A01/cv'])
            await call(endpoint, { user, expected: 403 })
          await call('interviews/I-A01/assessment', {
            user,
            method: 'POST',
            expected: 403,
            body: { comment: 'Denied.' },
          })
        }
        for (const user of ['u-exec', 'u-studenta']) {
          await call('interviews', { user, expected: 403 })
          await call('interviews/I-A01', { user, expected: 403 })
          await call('interviews/I-A01/assessment', {
            user,
            method: 'POST',
            expected: 403,
            body: { comment: 'Denied.' },
          })
        }
        await detail(page, 'I-A02')
        await page.getByRole('heading', { name: 'Interview unavailable', exact: true }).waitFor()
        assert.equal(await page.getByText('Nguyễn Hoài An', { exact: true }).count(), 0)
        await detail(page, 'I-missing')
        await page.getByText('The resource was not found.', { exact: true }).waitFor()
        await call('interviews/I-missing/assessment', {
          user: 'u-int-content',
          method: 'POST',
          expected: 404,
          body: { comment: 'Missing.' },
        })
      },
    )
    await check('normal: protected CV download bytes and independent CV authorization', async () => {
      await detail(page, 'I-A01')
      await comment(page).waitFor()
      await page.getByRole('button', { name: 'Load CV', exact: true }).click()
      const link = page.getByRole('link', { name: 'Download CV (PDF)', exact: true })
      await link.waitFor()
      const downloadEvent = page.waitForEvent('download')
      await link.click()
      const download = await downloadEvent
      const downloadPath = await download.path()
      const authorizedBytes = await call('applications/A01/cv', { user: 'u-int-content' })
      assert.equal(fs.readFileSync(downloadPath).equals(authorizedBytes), true)
      assert.equal(authorizedBytes.subarray(0, 5).toString(), '%PDF-')
      await call('applications/A02/cv', { user: 'u-int-content', expected: 403 })
    })
    await check(
      'candidate: direct list/detail reload, responsive layout, targets and keyboard at 360/768/1280',
      async () => {
        for (const width of [360, 768, 1280]) {
          await page.setViewportSize({ width, height: 1000 })
          await page.goto(origin + route)
          await page.getByRole('link', { name: 'View interview A01', exact: true }).waitFor()
          await page.reload()
          const link = page.getByRole('link', { name: 'View interview A01', exact: true })
          await link.waitFor()
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
          await page.screenshot({ path: path.join(evidence, `candidate-list-${width}.png`), fullPage: true })
          await link.focus()
          await page.keyboard.press('Enter')
          await comment(page).waitFor()
          await page.reload()
          await comment(page).waitFor()
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
          const small = await page
            .locator('button, a, input, select, textarea')
            .evaluateAll((nodes) =>
              nodes
                .filter((node) => node.getBoundingClientRect().height > 0 && node.getBoundingClientRect().height < 44)
                .map((node) => node.outerHTML),
            )
          assert.deepEqual(small, [])
          assert.equal(await page.locator('h1').count(), 1)
          await comment(page).focus()
          await page.keyboard.type('Keyboard draft.')
          assert.equal(await comment(page).inputValue(), 'Keyboard draft.')
          await page.screenshot({ path: path.join(evidence, `candidate-detail-${width}.png`), fullPage: true })
        }
      },
    )
    await check('normal: required/live validation, invalid score blocking and keyboard correction focus', async () => {
      await detail(page, 'I-A01')
      await comment(page).waitFor()
      requests.length = 0
      await submit(page).click()
      await page.waitForFunction(() => document.activeElement?.id === 'assessment-comment')
      await page.getByText('Enter a written assessment.', { exact: true }).waitFor()
      await comment(page).fill('A01 written assessment.')
      await page.getByLabel('Fit', { exact: true }).fill('6')
      await submit(page).click()
      await page.waitForFunction(() => document.activeElement?.id === 'assessment-fit')
      await page.getByLabel('Fit', { exact: true }).fill('1.5')
      assert.equal(await page.getByLabel('Fit', { exact: true }).getAttribute('aria-invalid'), 'true')
      await page.getByLabel('Fit', { exact: true }).fill('')
      assert.equal(await page.getByLabel('Fit', { exact: true }).getAttribute('aria-invalid'), 'false')
      assert.equal(requests.filter((item) => item.method === 'POST').length, 0)
    })
    await check('actual mock: validation rejects invalid comment/scores/recommendation without mutation', async () => {
      for (const body of [
        { comment: ' ' },
        ...[0, 6, null, '3', 1.5].map((fit) => ({ comment: 'Valid comment.', scores: { fit } })),
        { comment: 'Valid.', scores: { other: 3 } },
        { comment: 'Valid.', recommendation: 'PASS' },
      ]) {
        const response = await call('interviews/I-A01/assessment', {
          user: 'u-int-content',
          method: 'POST',
          body,
          expected: 400,
        })
        assert.ok(Object.keys(response.error.fields).length)
      }
      assert.equal((await call('interviews/I-A01/assessment', { user: 'u-int-content' })).assessment, null)
    })
    await check(
      'normal: one comment-only submission, existing display, schedule flag and A01/A02 isolation',
      async () => {
        requests.length = 0
        await submit(page).evaluate((button) => {
          button.click()
          button.click()
        })
        await page.getByText('A01 written assessment.', { exact: true }).waitFor()
        assert.equal(requests.filter((item) => item.method === 'POST').length, 1)
        assert.equal(await submit(page).count(), 0)
        const a01 = (await call('interviews/I-A01/assessment', { user: 'u-int-content' })).assessment
        const a02 = (await call('interviews/I-A02/assessment', { user: 'u-int-comms' })).assessment
        assert.equal(a01.comment, 'A01 written assessment.')
        assert.equal(a02, null)
        assert.deepEqual(a01.scores, { fit: null, communication: null, motivation: null })
        assert.equal(a01.recommendation, null)
        await page.reload()
        await page.getByText('A01 written assessment.', { exact: true }).waitFor()
        await page.getByRole('link', { name: 'Back to my interviews', exact: true }).click()
        const row = page
          .locator('.interview-list > li')
          .filter({ has: page.getByRole('link', { name: 'View interview A01', exact: true }) })
        await row.getByText('Assessment submitted', { exact: true }).waitFor()
        const comms = await pageFor('int-comms')
        await detail(comms, 'I-A02')
        await comment(comms).waitFor()
        await comment(comms).fill('A02 independent assessment.')
        await comms.getByLabel('Fit', { exact: true }).fill('1')
        await comms.getByLabel('Motivation', { exact: true }).fill('5')
        await comms.getByLabel('Recommendation (optional)', { exact: true }).selectOption('fail')
        await submit(comms).click()
        await comms.getByText('A02 independent assessment.', { exact: true }).waitFor()
        assert.deepEqual((await call('interviews/I-A02/assessment', { user: 'u-int-comms' })).assessment.scores, {
          fit: 1,
          communication: null,
          motivation: 5,
        })
        assert.deepEqual((await call('interviews/I-A01/assessment', { user: 'u-int-content' })).assessment, a01)
        await comms.context().close()
      },
    )
    await check('normal: duplicate race reconciles saved data and preserves the first assessment', async () => {
      await detail(page, 'I-A07')
      await comment(page).waitFor()
      await comment(page).fill('Unsaved competing draft.')
      const saved = (
        await call('interviews/I-A07/assessment', {
          user: 'u-int-content',
          method: 'POST',
          expected: 201,
          body: { comment: 'Saved in another session.' },
        })
      ).assessment
      await submit(page).click()
      await page.getByText('Saved in another session.', { exact: true }).waitFor()
      assert.equal(await submit(page).count(), 0)
      assert.deepEqual((await call('interviews/I-A07/assessment', { user: 'u-int-content' })).assessment, saved)
    })
    await check('injected UI probes: field errors, protected CV denial and recoverable uncertain save', async () => {
      await detail(page, 'I-A03')
      await comment(page).waitFor()
      await comment(page).fill('Retained input.')
      await page.route('**/api/interviews/I-A03/assessment', (handler) =>
        handler.request().method() === 'POST'
          ? handler.fulfill({
              status: 400,
              contentType: 'application/json',
              body: JSON.stringify({
                error: {
                  code: 'VALIDATION_ERROR',
                  message: 'Check the assessment.',
                  fields: {
                    comment: 'Server comment problem.',
                    'scores.fit': 'Server score problem.',
                    recommendation: 'Server recommendation problem.',
                  },
                },
              }),
            })
          : handler.continue(),
      )
      await submit(page).click()
      await page.getByText('Server comment problem.', { exact: true }).waitFor()
      for (const name of ['Written assessment (required)', 'Fit', 'Recommendation (optional)']) {
        const input = page.getByLabel(name, { exact: true })
        assert.equal(await input.getAttribute('aria-invalid'), 'true')
        assert.ok(await input.getAttribute('aria-describedby'))
      }
      assert.equal(await comment(page).inputValue(), 'Retained input.')
      await page.unroute('**/api/interviews/I-A03/assessment')
      await page.route('**/api/applications/A03/cv', (handler) =>
        handler.fulfill({
          status: 403,
          contentType: 'application/json',
          body: '{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}',
        }),
      )
      await page.getByRole('button', { name: 'Load CV', exact: true }).click()
      await page.getByRole('button', { name: 'Retry CV', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: 'Download CV (PDF)', exact: true }).count(), 0)
      await page.unroute('**/api/applications/A03/cv')
      await page.getByRole('button', { name: 'Retry CV', exact: true }).click()
      await page.getByRole('link', { name: 'Download CV (PDF)', exact: true }).waitFor()
      await page.route('**/api/interviews/I-A03/assessment', (handler) =>
        handler.fulfill({
          status: 500,
          contentType: 'application/json',
          body: '{"error":{"code":"SERVER_ERROR","message":"Injected uncertain response."}}',
        }),
      )
      await submit(page).click()
      await page.getByRole('button', { name: 'Check saved assessment', exact: true }).waitFor()
      assert.equal(await submit(page).isDisabled(), true)
      assert.equal(await comment(page).inputValue(), 'Retained input.')
      await page.unroute('**/api/interviews/I-A03/assessment')
      await page.getByRole('button', { name: 'Check saved assessment', exact: true }).click()
      await submit(page).waitFor({ state: 'visible' })
      await submit(page).isEnabled()
      assert.equal(await comment(page).inputValue(), 'Retained input.')
    })
    await check('injected UI probe: late detail cannot replace a newly selected interview', async () => {
      await page.route('**/api/interviews/I-A07', async (handler) => {
        await sleep(1500)
        try {
          await handler.continue()
        } catch {}
      })
      await detail(page, 'I-A07')
      await page.getByRole('link', { name: 'Back to my interviews', exact: true }).click()
      await page.getByRole('link', { name: 'View interview A03', exact: true }).click()
      await comment(page).waitFor()
      await sleep(1700)
      assert.ok(page.url().endsWith('/I-A03'))
      assert.equal(await page.getByText('Saved in another session.', { exact: true }).count(), 0)
      await page.unroute('**/api/interviews/I-A07')
    })
    await check('candidate: wrong-role direct URLs/reload redirect before C10 reads; reduced motion', async () => {
      for (const role of ['exec', 'studentA']) {
        const other = await pageFor(role)
        const reads = []
        other.on('request', (r) => {
          if (r.url().includes('/api/interviews')) reads.push(r.url())
        })
        await other.goto(origin + route + '/I-A01')
        await other.waitForURL(origin + (role === 'exec' ? '/executive' : '/applicant'))
        await other.reload()
        assert.equal(reads.length, 0)
        assert.equal(await other.getByRole('link', { name: 'My interviews', exact: true }).count(), 0)
        await other.context().close()
      }
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await detail(page, 'I-A03')
      await comment(page).waitFor()
      assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true)
    })
    await endMock('normal')
    for (const mode of ['slow', 'error', 'empty']) {
      await startMock(mode)
      await check(`actual ${mode} mode: direct list/detail states and resource Retry`, async () => {
        await page.goto(origin + route)
        if (mode === 'slow') {
          await page.getByText('Loading your assigned interviews…', { exact: true }).waitFor()
          await page.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
          await detail(page, 'I-A01')
          await page.getByText('Loading interview detail…', { exact: true }).waitFor()
          await page.getByRole('heading', { name: 'Interview unavailable', exact: true }).waitFor()
        }
        if (mode === 'empty') {
          await page.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
          assert.equal(await page.locator('.interview-list li').count(), 0)
        }
        if (mode === 'error') {
          await page.getByRole('button', { name: 'Retry', exact: true }).waitFor()
          await page.evaluate(() => {
            window.s6NoReload = 1
          })
          await endMock('error')
          await startMock()
          await page.getByRole('button', { name: 'Retry', exact: true }).click()
          await page.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
          assert.equal(await page.evaluate(() => window.s6NoReload), 1)
        }
      })
      if (mode !== 'error') await endMock(mode)
      else await endMock('retry-normal')
    }
    // Original server source/data are unchanged. Only the copied authoritative now() reads a controlled file.
    const clockDir = path.join(root, '.playwright-mcp/s6-clock-mock')
    fs.mkdirSync(clockDir, { recursive: true })
    fs.cpSync(path.join(root, 'mock'), clockDir, { recursive: true })
    const clockFile = path.join(clockDir, 's6-clock.json')
    fs.writeFileSync(clockFile, JSON.stringify({ now: '2026-11-07T09:59:59+07:00' }))
    const serverFile = path.join(clockDir, 'server.mjs')
    const source = fs.readFileSync(serverFile, 'utf8')
    assert.ok(source.includes('? AFTER_INTERVIEWS : db.clock.now'))
    fs.writeFileSync(
      serverFile,
      source.replace(
        '? AFTER_INTERVIEWS : db.clock.now',
        "? JSON.parse(fs.readFileSync(new URL('./s6-clock.json', import.meta.url))).now : db.clock.now",
      ),
    )
    await startMock('normal', clockDir, 'server.mjs')
    await prepare()
    await confirm()
    await check(
      'isolated authoritative-clock copy: before-end 409, exact-end 201 and immutable duplicate',
      async () => {
        await detail(page, 'I-A07')
        await comment(page).waitFor()
        await comment(page).fill('Exact-end assessment.')
        await page.evaluate(() => {
          Date.now = () => new Date('2099-01-01T00:00:00Z').getTime()
        })
        await submit(page).click()
        await page.getByText('The interview has not ended yet.', { exact: true }).waitFor()
        await page.waitForFunction(() => !document.querySelector('form[aria-busy="true"]'))
        assert.equal(await comment(page).inputValue(), 'Exact-end assessment.')
        assert.equal((await call('interviews/I-A07/assessment', { user: 'u-int-content' })).assessment, null)
        fs.writeFileSync(clockFile, JSON.stringify({ now: '2026-11-07T10:00:00+07:00' }))
        await submit(page).click()
        await page.getByText('Exact-end assessment.', { exact: true }).waitFor()
        const saved = (await call('interviews/I-A07/assessment', { user: 'u-int-content' })).assessment
        assert.equal(saved.submittedAt, '2026-11-07T10:00:00+07:00')
        await call('interviews/I-A07/assessment', {
          user: 'u-int-content',
          method: 'POST',
          expected: 409,
          body: { comment: 'No overwrite.' },
        })
        assert.deepEqual((await call('interviews/I-A07/assessment', { user: 'u-int-content' })).assessment, saved)
      },
    )
    await endMock('isolated-clock')
    // One unchanged checker traversal on a fresh original integrated server, independent of browser mutations.
    await startMock()
    await check('fresh actual integrated mock: contract-check 01–07 and results regression', async () => {
      const child = start(
        ['tools/contract-check.mjs', '--base', base, '--json', path.join(evidence, 'contracts.json')],
        root,
      )
      const exitCode = await new Promise((resolve) => child.once('exit', resolve))
      fs.writeFileSync(path.join(evidence, 'contract-check.txt'), child.log())
      assert.equal(exitCode, 0, child.log().slice(-3000))
      const report = JSON.parse(fs.readFileSync(path.join(evidence, 'contracts.json')))
      assert.equal(report.examples.length, 146)
      assert.equal(report.examples.filter((item) => item.ok).length, 146)
      const resultsData = (await call('campaigns/sab-2026/results')).results
      assert.equal(resultsData.rows.find((row) => row.applicationId === 'A01').decision, 'pass')
      assert.equal(resultsData.rows.find((row) => row.applicationId === 'A02').decision, 'fail')
      await call('interviews/I-A01/assessment', { user: 'u-studenta', expected: 403 })
      await call('interviews/I-A03/assessment', {
        user: 'u-int-content',
        method: 'POST',
        expected: 201,
        body: { comment: 'Late initial assessment after publication.' },
      })
      assert.deepEqual(
        (await call('campaigns/sab-2026/results')).results.rows.map((row) => row.decision),
        resultsData.rows.map((row) => row.decision),
      )
    })
    await check('normal: existing contract assessments render after result publication', async () => {
      await page.goto(origin + route)
      await page.getByRole('link', { name: 'View interview A01', exact: true }).waitFor()
      await detail(page, 'I-A01')
      await page.getByRole('heading', { name: 'Written assessment', exact: true }).waitFor()
    })
    await endMock('contracts')
  } else {
    const prior = JSON.parse(fs.readFileSync(path.join(evidence, 'checks.json'), 'utf8'))
    results.push(...prior.results.filter((item) => item.status === 'PASS'))
    console.log(`Retained ${results.length} completed scenarios; resuming mode and final checks only.`)
  }
  const modeDir = path.join(root, '.playwright-mcp/s6-mode-mock')
  fs.mkdirSync(modeDir, { recursive: true })
  fs.cpSync(path.join(root, 'mock'), modeDir, { recursive: true })
  const modeFile = path.join(modeDir, 's6-mode.json')
  const setMode = (mode) => fs.writeFileSync(modeFile, JSON.stringify({ mode }))
  setMode('normal')
  const modeSource = fs
    .readFileSync(path.join(modeDir, 'server.mjs'), 'utf8')
    .replace('const MODE = process.env.MOCK_MODE', 'let MODE = process.env.MOCK_MODE')
    .replace(
      'const server = http.createServer(async (req, res) => {',
      "const server = http.createServer(async (req, res) => {\n  MODE = JSON.parse(fs.readFileSync(new URL('./s6-mode.json', import.meta.url))).mode;",
    )
  fs.writeFileSync(path.join(modeDir, 'server.mjs'), modeSource)
  await startMock('normal', modeDir, 'server.mjs')
  await prepare()
  await confirm()
  if (!page) page = await pageFor()
  await check(
    'isolated mode selector copy: Confirmed slow reads/submission, error retries and empty detail',
    async () => {
      setMode('slow')
      await detail(page, 'I-A07')
      await page.getByText('Loading interview detail…', { exact: true }).waitFor()
      await comment(page).waitFor()
      await comment(page).fill('Slow assessment.')
      const started = Date.now()
      await submit(page).click()
      await page.getByRole('button', { name: 'Checking assessment…', exact: true }).waitFor()
      assert.equal(await page.getByRole('button', { name: 'Checking assessment…', exact: true }).isDisabled(), true)
      await page.getByText('Assessment submitted', { exact: true }).waitFor()
      assert.ok(Date.now() - started >= 1800)
      setMode('error')
      await detail(page, 'I-A01')
      await page.getByRole('heading', { name: 'Interview unavailable', exact: true }).waitFor()
      setMode('normal')
      await page.getByRole('button', { name: 'Retry', exact: true }).click()
      await comment(page).waitFor()
      setMode('error')
      await comment(page).fill('Server failure draft.')
      await submit(page).click()
      await page.getByRole('button', { name: 'Check saved assessment', exact: true }).waitFor()
      assert.equal(await comment(page).inputValue(), 'Server failure draft.')
      assert.equal(await submit(page).isDisabled(), true)
      setMode('normal')
      await page.getByRole('button', { name: 'Check saved assessment', exact: true }).click()
      await page.waitForFunction(() => !document.querySelector('form[aria-busy="true"]'))
      assert.equal(await submit(page).isEnabled(), true)
      setMode('empty')
      await page.goto(origin + route)
      await page.getByRole('heading', { name: 'No assigned Confirmed interviews', exact: true }).waitFor()
      await detail(page, 'I-A01')
      await comment(page).waitFor()
      assert.equal(await page.getByRole('heading', { name: 'Nguyễn Hoài An', exact: true }).count(), 1)
      setMode('normal')
    },
  )
  await check(
    'final candidate: generic score accessibility, POST forbidden handling and required comment',
    async () => {
      await detail(page, 'I-A01')
      await comment(page).waitFor()
      assert.equal(await comment(page).getAttribute('required'), '')
      await comment(page).fill('Retained final draft.')
      await page.route('**/api/interviews/I-A01/assessment', (handler) =>
        handler.request().method() === 'POST'
          ? handler.fulfill({
              status: 400,
              contentType: 'application/json',
              body: '{"error":{"code":"VALIDATION_ERROR","message":"Invalid scores.","fields":{"scores":"Choose valid scores."}}}',
            })
          : handler.continue(),
      )
      await submit(page).click()
      await page.getByText('Choose valid scores.', { exact: true }).waitFor()
      for (const name of ['Fit', 'Communication', 'Motivation']) {
        const input = page.getByLabel(name, { exact: true })
        assert.equal(await input.getAttribute('aria-invalid'), 'true')
        assert.equal(await input.getAttribute('aria-describedby'), 'assessment-scores-error')
      }
      await page.unroute('**/api/interviews/I-A01/assessment')
      await page.route('**/api/interviews/I-A01/assessment', (handler) =>
        handler.request().method() === 'POST'
          ? handler.fulfill({
              status: 403,
              contentType: 'application/json',
              body: '{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}',
            })
          : handler.continue(),
      )
      await submit(page).click()
      await page.getByText('You may not access this resource.', { exact: true }).waitFor()
      assert.equal(await comment(page).inputValue(), 'Retained final draft.')
      await page.unroute('**/api/interviews/I-A01/assessment')
      assert.equal((await call('interviews/I-A01/assessment', { user: 'u-int-content' })).assessment, null)
    },
  )
  await endMock('isolated-modes')
  await check('production: observed unregistered C10 routes (integration acceptance remains BLOCKED)', async () => {
    const production = start(
      [vite, 'preview', '--host', '127.0.0.1', '--port', '4190', '--strictPort'],
      path.join(root, 'client'),
    )
    await ready('http://127.0.0.1:4190')
    for (const suffix of ['', '/I-A01']) {
      await page.goto('http://127.0.0.1:4190' + route + suffix)
      await page.getByRole('heading', { name: 'Page not found', exact: true }).waitFor()
    }
    await stop(production)
  })
  assert.deepEqual(errors, [])
}
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    fs.writeFileSync(
      path.join(evidence, 'checks.json'),
      JSON.stringify({ integration: 'isolated routing candidate', results, pageErrors: errors }, null, 2),
    )
    if (mock) fs.writeFileSync(path.join(evidence, 'last-server.log'), mock.log())
    await browser?.close()
    for (const child of children.reverse()) await stop(child)
  })
