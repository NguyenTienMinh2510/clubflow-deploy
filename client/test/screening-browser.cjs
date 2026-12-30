// Run from repository root with PLAYWRIGHT_MODULE pointing to an existing
// Playwright installation. No project dependency or shared-file edit is needed.
// The candidate is explicitly isolated from the production source/build.
const fs = require('node:fs')
const path = require('node:path')
const { spawn, spawnSync } = require('node:child_process')
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root = path.resolve(__dirname, '../..')
const temp = path.join(root, '.playwright-mcp/s5-candidate')
const evidence = path.join(root, 'client/test-results/s5')
const children = []
const results = []
const errors = []
let browser
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
fs.mkdirSync(evidence, { recursive: true })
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
async function ready(url) {
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(url)
      return
    } catch {
      await sleep(100)
    }
  }
  throw new Error(`Server unavailable: ${url}`)
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return
  const done = new Promise((resolve) => child.once('exit', resolve))
  child.kill()
  await done
}
async function check(name, fn) {
  console.log(`RUN ${name}`)
  await fn()
  results.push({ name, status: 'PASS' })
  console.log(`PASS ${name}`)
}
async function auth(email = 'exec@clubflow.test', password = 'exec-demo') {
  const response = await fetch('http://localhost:3108/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  assert.equal(response.status, 200)
  return response.json()
}
async function pageFor(account) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true })
  if (account)
    await context.addInitScript((value) => localStorage.setItem('clubflow.auth', JSON.stringify(value)), account)
  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  return page
}
async function apiData(endpoint, account, options = {}) {
  const response = await fetch(`http://localhost:3108/api/${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${account.token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
  assert.equal(response.status, 200)
  return response.json()
}
const route = '/executive/applications?campaignId=sab-2026'
const origin = 'http://localhost:4188'
async function open(page, suffix = '') {
  await page.goto(origin + route + suffix)
  await page.getByRole('heading', { name: 'Application screening', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Export CSV', exact: true }).waitFor({ state: 'visible' })
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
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
  app = "import ApplicationScreening from './pages/ApplicationScreening.jsx'\n" + app
  app = app.replace(
    '<Routes>',
    '<Routes>\n<Route path="/executive/applications" element={<RequireRole roles={[\'executive\']}><ApplicationScreening /></RequireRole>} />',
  )
  app = app.replace(
    "{user.role === 'executive' && <NavLink",
    "{user.role === 'executive' && <NavLink to=\"/executive/applications\">Applications</NavLink>}\n{user.role === 'executive' && <NavLink",
  )
  fs.writeFileSync(appPath, app)
  fs.writeFileSync(
    path.join(temp, 'vite.config.js'),
    fs.readFileSync(path.join(root, 'client/vite.config.js'), 'utf8').replaceAll('localhost:3001', 'localhost:3108'),
  )
  const vite = path.join(root, 'client/node_modules/vite/bin/vite.js')
  const build = spawnSync(process.execPath, [vite, 'build'], { cwd: temp, encoding: 'utf8', windowsHide: true })
  fs.writeFileSync(path.join(evidence, 'candidate-build.txt'), build.stdout + build.stderr)
  assert.equal(build.status, 0, build.stderr)
  const preview = start([vite, 'preview', '--host', '127.0.0.1', '--port', '4188', '--strictPort'], temp)
  await ready(origin)
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-gpu'] })
  let mock = start(['mock/server.mjs'], root, { PORT: '3108', MOCK_MODE: 'normal' })
  await ready('http://localhost:3108/api/campaigns')
  const account = await auth()
  const campaignResponse = await apiData('campaigns', account)
  const page = await pageFor()
  const requests = []
  page.on('request', (request) => {
    if (request.url().includes('/api/'))
      requests.push({ method: request.method(), path: new URL(request.url()).pathname + new URL(request.url()).search })
  })
  await check('candidate: actual sign-in returns to requested C7 URL', async () => {
    await page.goto(origin + route)
    await page.getByLabel('E-mail', { exact: true }).fill('exec@clubflow.test')
    await page.getByLabel('Password', { exact: true }).fill('exec-demo')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('button', { name: 'View A01', exact: true }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/executive/applications')
  })
  await check('normal: one read per resource; API statistics and pagination', async () => {
    requests.length = 0
    await open(page)
    await page.getByRole('button', { name: 'View A01', exact: true }).waitFor()
    await sleep(250)
    assert.equal(requests.length, 4, JSON.stringify(requests))
    assert.equal(new Set(requests.map((item) => item.path)).size, 4)
    const stats = await apiData('applications/statistics?campaignId=sab-2026', account)
    const displayed = await page.locator('.screening-counts dd').allTextContents()
    assert.deepEqual(
      displayed,
      [
        stats.totalApplications,
        stats.totalApplicants,
        stats.byStatus.submitted,
        stats.byStatus.shortlisted,
        stats.byStatus.rejected,
      ].map(String),
    )
    await page.getByRole('button', { name: 'Next page', exact: true }).click()
    await page.getByRole('button', { name: 'View A12', exact: true }).waitFor()
    assert.equal(new URL(page.url()).searchParams.get('page'), '2')
    await page.getByRole('button', { name: 'View A12', exact: true }).focus()
    await page.keyboard.press('Enter')
    await page.getByLabel('Private to the Executive', { exact: true }).waitFor()
    await page.locator('#screening-detail-title').focus()
    await page.keyboard.press('Escape')
    await page.locator('#screening-detail').waitFor({ state: 'detached' })
    assert.equal(new URL(page.url()).searchParams.get('page'), '2')
  })
  await check('normal: debounce, filters, sorting, CSV all rows and distinct people', async () => {
    await open(page)
    requests.length = 0
    await page.getByLabel('Search applications', { exact: true }).pressSequentially('Nguyen', { delay: 20 })
    await page.waitForURL(/q=Nguyen/)
    await page.getByRole('button', { name: 'View A01', exact: true }).waitFor()
    await sleep(250)
    assert.equal(requests.filter((item) => item.path.startsWith('/api/applications?')).length, 1)
    assert.equal(requests.filter((item) => item.path.startsWith('/api/applications/statistics?')).length, 1)
    await page.getByLabel('Position', { exact: true }).selectOption('p-content')
    await page.getByLabel('Screening status', { exact: true }).selectOption('shortlisted')
    await page.getByLabel('Sort by', { exact: true }).selectOption('applicantName')
    await page.getByLabel('Sort order', { exact: true }).selectOption('desc')
    await page.getByRole('button', { name: 'Export CSV', exact: true }).waitFor()
    await page.waitForFunction(() => !document.querySelector('button[disabled]')?.textContent?.includes('Export CSV'))
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV', exact: true }).click()
    const download = await downloadPromise
    const csv = fs.readFileSync(await download.path(), 'utf8')
    const csvRequest = requests.findLast((item) => item.path.includes('export.csv'))
    assert.ok(csvRequest.path.includes('sortOrder=desc'))
    assert.ok(!csvRequest.path.includes('page='))
    assert.ok(!csv.includes('statement'))
    assert.ok(!csv.includes('note'))
    const csvUrl = new URL(csvRequest.path, 'http://test')
    const expected = await fetch('http://localhost:3108' + csvUrl.pathname + csvUrl.search, {
      headers: { Authorization: `Bearer ${account.token}` },
    }).then((response) => response.text())
    assert.equal(csv.replace(/^\uFEFF/, ''), expected.replace(/^\uFEFF/, ''))
  })
  await check('normal: drawer, authenticated PDF, private note and A01/A02 isolation', async () => {
    await open(page, '&q=Nguyen&sortBy=applicantName&sortOrder=desc')
    await page.getByRole('button', { name: 'View A01', exact: true }).click()
    await page
      .getByLabel('Private to the Executive', { exact: true })
      .fill('C7 note: portfolio <script>safe text</script>')
    const before = await apiData('applications/A02', account)
    await page.getByRole('button', { name: 'Save Changes', exact: true }).click()
    await page.getByText('Internal note saved.', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Load CV', exact: true }).click()
    await page.getByRole('link', { name: 'Open CV PDF in new tab', exact: true }).waitFor()
    assert.match(await page.locator('iframe').getAttribute('src'), /^blob:/)
    assert.equal(
      (await apiData('applications/A01', account)).application.note,
      'C7 note: portfolio <script>safe text</script>',
    )
    assert.deepEqual(await apiData('applications/A02', account), before)
    await page.locator('#screening-detail-title').focus()
    await page.keyboard.press('Escape')
    await page.locator('#screening-detail').waitFor({ state: 'detached' })
    assert.equal(await page.locator('#screening-detail').count(), 0)
    assert.equal(await page.evaluate(() => document.activeElement.id), 'screening-open-A01')
    assert.equal(new URL(page.url()).searchParams.get('q'), 'Nguyen')
    assert.equal(new URL(page.url()).searchParams.get('sortOrder'), 'desc')
  })
  await check('normal: Unicode validation, double-submit guard and filtered-page recovery', async () => {
    await open(page, '&status=submitted&applicationId=A12')
    const note = page.getByLabel('Private to the Executive', { exact: true })
    await note.fill('😀'.repeat(2001))
    requests.length = 0
    await page.getByRole('button', { name: 'Save Changes', exact: true }).click()
    assert.equal(await note.getAttribute('aria-invalid'), 'true')
    assert.equal(requests.filter((item) => item.method === 'PATCH').length, 0)
    await note.fill('Valid note')
    await page.getByRole('button', { name: 'Save Changes', exact: true }).click()
    await page.getByText('Internal note saved.', { exact: true }).waitFor()
    const before = await apiData('applications/A02', account)
    requests.length = 0
    await page.getByRole('button', { name: 'Shortlist Candidate', exact: true }).evaluate((button) => {
      button.click()
      button.click()
    })
    await page.getByText("This application's screening decision is final.", { exact: true }).waitFor()
    assert.equal(requests.filter((item) => item.method === 'PATCH' && item.path.endsWith('/screening')).length, 1)
    await page.getByRole('heading', { name: 'No matching applications', exact: true }).waitFor()
    assert.deepEqual(await apiData('applications/A02', account), before)
    assert.equal((await apiData('applications/A12', account)).application.status, 'shortlisted')
  })
  await check('normal: direct URL/reload at 360/768/1280, no overlap or page overflow', async () => {
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 1000 })
      await open(page, '&q=Nguyen&applicationId=A01')
      await page.getByLabel('Private to the Executive', { exact: true }).waitFor()
      await page.reload()
      await page.getByLabel('Private to the Executive', { exact: true }).waitFor()
      assert.equal(await page.locator('h1').count(), 1)
      const geometry = await page.evaluate(() => {
        const list = document.querySelector('.screening-list').getBoundingClientRect()
        const drawer = document.querySelector('.screening-detail').getBoundingClientRect()
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          overlap:
            list.left < drawer.right &&
            list.right > drawer.left &&
            list.top < drawer.bottom &&
            list.bottom > drawer.top,
        }
      })
      assert.deepEqual(geometry, { overflow: false, overlap: false })
      const shortTargets = await page
        .locator('.screening button:visible, .screening a.btn:visible')
        .evaluateAll((elements) =>
          elements
            .filter((element) => element.getBoundingClientRect().height < 43.9)
            .map((element) => element.textContent),
        )
      assert.deepEqual(shortTargets, [])
      await page.screenshot({ path: path.join(evidence, `candidate-c7-${width}.png`), fullPage: true })
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, '&applicationId=A01')
    await page.getByLabel('Private to the Executive', { exact: true }).waitFor()
    await page.getByRole('link', { name: 'Continue to Interview Scheduling', exact: true }).click()
    await page.getByRole('heading', { name: 'Interview scheduling', exact: true }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/executive/schedule')
  })
  await check('normal: Applicant and Interviewer blocked before C7 data reads', async () => {
    for (const credentials of [
      ['studenta@clubflow.test', 'studenta-demo', '/applicant'],
      ['int-content@clubflow.test', 'int-content-demo', '/interviewer'],
    ]) {
      const foreign = await pageFor(await auth(credentials[0], credentials[1]))
      const reads = []
      foreign.on('request', (request) => {
        if (request.url().includes('/api/applications') || request.url().includes('/api/campaigns'))
          reads.push(request.url())
      })
      await foreign.goto(origin + route + '&applicationId=A01')
      await foreign.waitForURL(origin + credentials[2])
      assert.deepEqual(reads, [])
      await foreign.context().close()
    }
  })
  fs.writeFileSync(path.join(evidence, 'normal-requests.json'), JSON.stringify(requests, null, 2) + '\n')
  await page.context().close()
  fs.writeFileSync(path.join(evidence, 'normal-mock.log'), mock.log())
  await stop(mock)
  // Prepared state is a separate copy of the real integrated server, with only
  // A01's screening status reset so the literal issue acceptance can be run.
  const fixture = path.join(root, '.playwright-mcp/s5-prepared-mock')
  fs.cpSync(path.join(root, 'mock'), fixture, { recursive: true })
  const applicationsFile = path.join(fixture, 'data/applications.json')
  const applications = JSON.parse(fs.readFileSync(applicationsFile, 'utf8'))
  applications.find((item) => item.id === 'A01').status = 'submitted'
  fs.writeFileSync(applicationsFile, JSON.stringify(applications))
  mock = start([path.join(fixture, 'server.mjs')], root, { PORT: '3108', MOCK_MODE: 'normal' })
  await ready('http://localhost:3108/api/campaigns')
  const prepared = await pageFor(account)
  await check('prepared seed: Shortlist A01 leaves A02 unchanged; Reject A12 with public reason', async () => {
    const before = await apiData('applications/A02', account)
    await open(prepared, '&applicationId=A01')
    await prepared.getByRole('button', { name: 'Shortlist Candidate', exact: true }).click()
    await prepared.getByText("This application's screening decision is final.", { exact: true }).waitFor()
    assert.deepEqual(await apiData('applications/A02', account), before)
    assert.equal((await apiData('applications/A01', account)).application.status, 'shortlisted')
    await open(prepared, '&applicationId=A12')
    const reason = prepared.getByLabel('Public rejection reason (optional)', { exact: true })
    await reason.fill('😀'.repeat(501))
    await prepared.getByRole('button', { name: 'Reject Candidate', exact: true }).click()
    assert.equal(await reason.getAttribute('aria-invalid'), 'true')
    await reason.fill('More portfolio examples are needed.')
    await prepared.getByRole('button', { name: 'Reject Candidate', exact: true }).click()
    await prepared.getByText(/Public reason: More portfolio examples are needed/).waitFor()
    const rejected = (await apiData('applications/A12', account)).application
    assert.equal(rejected.status, 'rejected')
    assert.equal(rejected.rejectionReason, 'More portfolio examples are needed.')
  })
  await check('injected failures: field 400 preserves draft; 409 locks writes without retry', async () => {
    await open(prepared, '&applicationId=A01')
    const note = prepared.getByLabel('Private to the Executive', { exact: true })
    await note.fill('Keep this unsaved draft')
    await prepared.route('**/api/applications/A01/note', (route) =>
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Note validation failed.',
            fields: { note: 'Injected note validation.' },
          },
        }),
      }),
    )
    await prepared.getByRole('button', { name: 'Save Changes', exact: true }).click()
    await prepared.getByText('Injected note validation.', { exact: true }).waitFor()
    assert.equal(await note.inputValue(), 'Keep this unsaved draft')
    assert.equal(await note.getAttribute('aria-invalid'), 'true')
    await prepared.unroute('**/api/applications/A01/note')
    await prepared.route('**/api/applications/A01/note', (route) =>
      route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'CONFLICT', message: 'The schedule was confirmed by another session.' },
        }),
      }),
    )
    await prepared.getByRole('button', { name: 'Save Changes', exact: true }).click()
    await prepared.getByText('The schedule was confirmed by another session.', { exact: true }).waitFor()
    assert.equal(await prepared.getByRole('button', { name: 'Save Changes', exact: true }).isDisabled(), true)
    assert.equal(await note.inputValue(), 'Keep this unsaved draft')
    await prepared.unroute('**/api/applications/A01/note')
  })
  await check('injected failures: list/statistics/detail/CV/CSV Retry; stale detail cancellation', async () => {
    const failure = (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'SERVER_ERROR', message: 'Injected transport failure.' } }),
      })
    for (const [pattern, title] of [
      ['**/api/applications?**', 'Applications could not be loaded'],
      ['**/api/applications/statistics?**', 'Statistics could not be loaded'],
      ['**/api/applications/A01', 'Application details could not be loaded'],
    ]) {
      await prepared.route(pattern, failure)
      await prepared.goto(origin + route + '&applicationId=A01')
      const state = prepared
        .locator('.state-error')
        .filter({ has: prepared.getByRole('heading', { name: title, exact: true }) })
      await state.waitFor()
      await prepared.unroute(pattern)
      await state.getByRole('button', { name: 'Retry', exact: true }).click()
      await prepared.getByRole('button', { name: 'View A01', exact: true }).waitFor()
      await prepared.getByLabel('Private to the Executive', { exact: true }).waitFor()
      await state.waitFor({ state: 'detached' })
    }
    await prepared.route('**/api/applications/A01/cv', failure)
    await prepared.getByRole('button', { name: 'Load CV', exact: true }).click()
    const cvError = prepared
      .locator('.state-error')
      .filter({ has: prepared.getByRole('heading', { name: 'CV could not be loaded', exact: true }) })
    await cvError.waitFor()
    await prepared.unroute('**/api/applications/A01/cv')
    await cvError.getByRole('button', { name: 'Retry', exact: true }).click()
    await prepared.getByRole('link', { name: 'Open CV PDF in new tab', exact: true }).waitFor()
    await prepared.route('**/api/applications/export.csv?**', failure)
    await prepared.getByRole('button', { name: 'Export CSV', exact: true }).click()
    const csvError = prepared
      .locator('.state-error')
      .filter({ has: prepared.getByRole('heading', { name: 'CSV export failed', exact: true }) })
    await csvError.waitFor()
    await prepared.unroute('**/api/applications/export.csv?**')
    const download = prepared.waitForEvent('download')
    await csvError.getByRole('button', { name: 'Retry', exact: true }).click()
    await download
    await prepared.getByRole('button', { name: 'Close details', exact: true }).click()
    await prepared.route('**/api/applications/A01', async (route) => {
      await sleep(800)
      await route.continue().catch(() => {})
    })
    await prepared.getByRole('button', { name: 'View A01', exact: true }).click()
    await prepared.getByRole('button', { name: 'View A02', exact: true }).click()
    await prepared.getByRole('heading', { name: 'Application A02', exact: true }).waitFor()
    await prepared.getByLabel('Private to the Executive', { exact: true }).waitFor()
    await sleep(1000)
    assert.equal(await prepared.locator('#screening-detail-title').textContent(), 'Application A02')
    await prepared.unroute('**/api/applications/A01')
  })
  await prepared.context().close()
  fs.writeFileSync(path.join(evidence, 'prepared-mock.log'), mock.log())
  await stop(mock)
  for (const mode of ['slow', 'error', 'empty']) {
    mock = start(['mock/server.mjs'], root, { PORT: '3108', MOCK_MODE: mode })
    await ready('http://localhost:3108/api/auth/me')
    const modePage = await pageFor(account)
    await check(`${mode}: real mock direct route and recovery state`, async () => {
      await modePage.goto(origin + route)
      if (mode === 'slow') {
        await modePage.getByText('Loading campaigns…', { exact: true }).waitFor()
        await modePage.getByRole('button', { name: 'View A01', exact: true }).waitFor({ timeout: 20000 })
      } else if (mode === 'empty') {
        await modePage.getByRole('heading', { name: 'No published campaign', exact: true }).waitFor()
        assert.deepEqual(await modePage.locator('.screening-counts dd').allTextContents(), ['0', '0', '0', '0', '0'])
      } else {
        await modePage.getByRole('heading', { name: 'Campaigns could not be loaded', exact: true }).waitFor()
        let navigations = 0
        modePage.on('framenavigated', () => navigations++)
        await stop(mock)
        fs.writeFileSync(path.join(evidence, 'error-before-retry.log'), mock.log())
        mock = start(['mock/server.mjs'], root, { PORT: '3108', MOCK_MODE: 'normal' })
        await ready('http://localhost:3108/api/campaigns')
        await modePage.getByRole('button', { name: 'Retry', exact: true }).click()
        await modePage.getByRole('button', { name: 'View A01', exact: true }).waitFor()
        assert.equal(navigations, 0)
      }
    })
    if (mode === 'empty')
      await check(
        'empty: scoped counts/list/CSV from real API with injected published-campaign discovery',
        async () => {
          // Empty mode also removes campaign discovery. Keep this boundary explicit:
          // inject only discovery; application list/statistics/CSV remain real empty-mode reads.
          await modePage.route('**/api/campaigns', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(campaignResponse) }),
          )
          await open(modePage)
          await modePage.getByRole('heading', { name: 'No matching applications', exact: true }).waitFor()
          assert.deepEqual(await modePage.locator('.screening-counts dd').allTextContents(), ['0', '0', '0', '0', '0'])
          const downloadPromise = modePage.waitForEvent('download')
          await modePage.getByRole('button', { name: 'Export CSV', exact: true }).click()
          const csv = fs.readFileSync(await (await downloadPromise).path(), 'utf8')
          assert.equal(csv.replace(/^\uFEFF/u, '').split('\r\n').length, 2)
          await modePage.unroute('**/api/campaigns')
        },
      )
    await modePage.context().close()
    fs.writeFileSync(path.join(evidence, `${mode}-mock.log`), mock.log())
    await stop(mock)
  }
  mock = start(['mock/server.mjs'], root, { PORT: '3108', MOCK_MODE: 'normal' })
  await ready('http://localhost:3108/api/campaigns')
  await check('fresh integrated mock: all contracts; actual Confirmed locks C7', async () => {
    const checker = start(['tools/contract-check.mjs', '--base', 'http://localhost:3108'], root)
    await new Promise((resolve) => checker.once('exit', resolve))
    fs.writeFileSync(path.join(evidence, 'contract-check.txt'), checker.log())
    assert.equal(checker.exitCode, 0, checker.log())
    const confirmed = await pageFor(account)
    await open(confirmed, '&applicationId=A01')
    await confirmed
      .getByText('Schedule Confirmed. Application notes and screening decisions are read-only.', { exact: true })
      .waitFor()
    await confirmed.getByLabel('Private to the Executive', { exact: true }).waitFor()
    assert.equal(await confirmed.getByRole('button', { name: 'Save Changes', exact: true }).isDisabled(), true)
    await confirmed.context().close()
  })
  fs.writeFileSync(path.join(evidence, 'contract-mock.log'), mock.log())
  await stop(mock)
  const production = start(
    [vite, 'preview', '--host', '127.0.0.1', '--port', '4189', '--strictPort'],
    path.join(root, 'client'),
  )
  await ready('http://localhost:4189')
  await check('production boundary: actual App.jsx still shows not-found for unregistered C7', async () => {
    const actual = await pageFor(account)
    await actual.goto('http://localhost:4189' + route)
    await actual.getByRole('heading', { name: 'Page not found', exact: true }).waitFor()
    assert.equal(await actual.getByRole('heading', { name: 'Application screening', exact: true }).count(), 0)
    await actual.context().close()
  })
  await stop(production)
  assert.deepEqual(errors, [])
  await stop(preview)
}

main()
  .catch((error) => {
    console.error(error)
    results.push({ name: 'run', status: 'FAIL', error: error.stack })
    process.exitCode = 1
  })
  .finally(async () => {
    if (browser) await browser.close()
    for (const [index, child] of children.entries()) {
      if (process.exitCode) fs.writeFileSync(path.join(evidence, `process-${index}.log`), child.log())
      await stop(child)
    }
    fs.writeFileSync(
      path.join(evidence, 'checks.json'),
      JSON.stringify(
        {
          integration:
            'Temporary candidate App.jsx route/header patch only; actual integrated mock server and seeds except explicitly labelled injected cases.',
          results,
          pageErrors: errors,
        },
        null,
        2,
      ) + '\n',
    )
  })
