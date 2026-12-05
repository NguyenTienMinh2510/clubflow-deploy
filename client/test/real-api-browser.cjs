// C5, C6, C7 and C10 on the built client against the real Express server and PostgreSQL (#112).
//
//   npm run build
//   DATABASE_URL=postgres://… PLAYWRIGHT_MODULE=… node test/real-api-browser.cjs
//
// The database is DROPPED and reseeded: use a throwaway one. Uses ports 3001 and 4173.
// EVIDENCE_DIR (optional) receives screenshots, the request log and results.json.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const assert = require('node:assert/strict')
const { spawn, spawnSync } = require('node:child_process')
const { randomBytes } = require('node:crypto')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

const client = path.resolve(__dirname, '..')
const serverDir = path.resolve(client, '../server')
const out = path.resolve(process.env.EVIDENCE_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'cf112-')))
fs.mkdirSync(out, { recursive: true })
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to a throwaway database.')
const env = {
  ...process.env,
  PORT: '3001',
  JWT_SECRET: randomBytes(32).toString('hex'),
  UPLOAD_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'cf112-up-')),
  APP_TODAY: '2026-10-20T10:00:00+07:00',
}
const api = 'http://127.0.0.1:3001/api'
const origin = 'http://127.0.0.1:4173'
const results = []
const pageErrors = []
const children = []
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let serverLog = ''
let browser

function start(args, cwd) {
  const child = spawn(process.execPath, args, { cwd, env, windowsHide: true })
  child.stdout.on('data', (x) => (serverLog += x))
  child.stderr.on('data', (x) => (serverLog += x))
  children.push(child)
}
async function ready(url) {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(url)
      return
    } catch {
      await sleep(100)
    }
  }
  throw new Error(`Unavailable: ${url}`)
}
const tokens = {}
async function token(user) {
  if (!tokens[user]) {
    const res = await fetch(`${api}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(account(user)),
    })
    tokens[user] = (await res.json()).token
  }
  return tokens[user]
}
const account = (user) => ({
  email: `${user.toLowerCase()}@clubflow.test`,
  password: `${user.toLowerCase()}-demo`,
})
async function call(endpoint, { method = 'GET', body, user = 'exec', expected = 200 } = {}) {
  const res = await fetch(`${api}/${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${await token(user)}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null
  assert.equal(res.status, expected, `${method} ${endpoint}: ${JSON.stringify(data)}`)
  return data
}
async function pageFor(user, route) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => pageErrors.push(e.message))
  await page.goto(origin + route)
  await page.getByLabel('E-mail', { exact: true }).fill(account(user).email)
  await page.getByLabel('Password', { exact: true }).fill(account(user).password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(origin + route)
  return page
}
// A failed check is recorded and the walk goes on, so one run lists every problem.
async function check(step, name, fn) {
  try {
    await fn()
    results.push({ step, name, status: 'PASS' })
  } catch (e) {
    results.push({ step, name, status: 'FAIL', error: e.message.split('\n').slice(0, 6).join(' | ') })
  }
  console.log(`${results.at(-1).status} ${step} ${name}`)
}
async function layout(page, label) {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.reload()
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('h1').count(), 1, `${label} ${width}: one h1`)
    const problems = await page.evaluate(() => {
      const list = []
      if (document.documentElement.scrollWidth > innerWidth) list.push('horizontal overflow')
      for (const el of document.querySelectorAll('main button, main a.btn, main select, main input[type=file]')) {
        const box = el.getBoundingClientRect()
        if (box.width && box.height < 44) list.push(`short control "${el.textContent.trim()}" ${box.height}`)
      }
      const drawer = document.querySelector('.screening-detail')
      const table = document.querySelector('.screening-list')
      if (drawer && table) {
        const a = drawer.getBoundingClientRect()
        const b = table.getBoundingClientRect()
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)
          list.push('drawer covers the list')
      }
      return list
    })
    await page.screenshot({ path: path.join(out, `${label}-${width}.png`), fullPage: true })
    assert.deepEqual(problems, [], `${label} ${width}`)
  }
  await page.setViewportSize({ width: 1280, height: 900 })
}

// Slow then failed load: the screen shows loading, then the error with Retry; Retry loads without a page reload.
async function states(page, pattern, route, loaded) {
  let release
  const held = new Promise((r) => (release = r))
  await page.route(pattern, async (r) => {
    await held
    await r.abort()
  })
  await page.goto(origin + route)
  await page
    .getByText(/^Loading/)
    .first()
    .waitFor({ state: 'attached' })
  release()
  const retry = page.getByRole('button', { name: /Retry|Try again/ }).first()
  await retry.waitFor()
  await page.unroute(pattern)
  await page.evaluate(() => (window.cfNoReload = true))
  await retry.click()
  await loaded().waitFor()
  assert(await page.evaluate(() => window.cfNoReload), 'Retry reloaded the page')
}

const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')
const file = (name, buffer = pdf, mimeType = 'application/pdf') => ({ name, mimeType, buffer })
const cvName = 'Đơn ứng tuyển Nguyễn An.pdf'

async function chooseWindows(page) {
  const boxes = page.getByRole('checkbox')
  for (let i = 0; i < 3; i++) await boxes.nth(i).check()
}
function countPosts(page) {
  const posts = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/applications') posts.push(r)
  })
  return posts
}

async function c5() {
  const route = '/applicant/apply?campaignId=sab-2026&positionId=p-events'
  const page = await pageFor('studentA', route)
  const posts = countPosts(page)
  const submit = page.getByRole('button', { name: 'Submit application' })
  const cv = page.getByLabel('CV (PDF)')
  const statement = page.getByLabel('Motivation statement')

  await check('C5', 'profile comes from the server', async () => {
    assert.equal(await page.getByLabel('Student ID').inputValue(), '24127301', 'student id')
  })
  await check('C5', 'empty and invalid input is blocked before any request, with field errors', async () => {
    await submit.click()
    for (const id of ['cv', 'statement', 'windowIds']) await page.locator(`#application-${id}-error`).waitFor()
    await statement.fill(Array(301).fill('word').join(' '))
    assert.match(await page.locator('#application-statement-error').innerText(), /300/)
    for (const [bad, text] of [
      [file('cv.txt', pdf, 'text/plain'), /PDF/],
      [file('big.pdf', Buffer.concat([pdf, Buffer.alloc(5 * 1024 * 1024)])), /5 MB/],
      [file('page.pdf', Buffer.from('<html></html>')), /PDF header/],
    ]) {
      await cv.setInputFiles(bad)
      await submit.click()
      await page.locator('#application-cv-error').filter({ hasText: text }).waitFor()
    }
    assert.equal(posts.length, 0)
  })
  await statement.fill('I want to help run SAB events.')
  await chooseWindows(page)
  await cv.setInputFiles(file(cvName))
  await check('C5', "a server 400 appears on its field and keeps the form's values", async () => {
    // The request is altered on the way so the real server has something to refuse.
    await page.route('**/api/applications', async (r) => {
      const body = r.request().postDataBuffer().toString('latin1')
      await r.continue({ postData: Buffer.from(body.replace('studenta@clubflow.test', 'not-an-email'), 'latin1') })
    })
    await submit.click()
    await page.locator('#application-email-error').waitFor()
    await page.unroute('**/api/applications')
    assert.equal(await statement.inputValue(), 'I want to help run SAB events.')
    assert.equal(await page.getByLabel('Email').getAttribute('aria-invalid'), 'true')
    await page.getByLabel('Email').fill('studenta@clubflow.test')
  })
  await check('C5', 'valid upload creates one application; a double click sends one POST', async () => {
    posts.length = 0
    await submit.dblclick()
    await page.getByText('Application submitted').waitFor()
    assert.equal(posts.length, 1)
    const { application } = await call('applications/A14', { user: 'studentA' })
    assert.equal(application.positionId, 'p-events')
    assert.equal(application.cv.sizeBytes, pdf.length)
  })
  await check('C5', 'the uploaded file name keeps its Vietnamese letters', async () => {
    const { application } = await call('applications/A14', { user: 'studentA' })
    assert.equal(application.cv.fileName, cvName)
  })
  await check('C5', 'a second application for Content shows the existing one (409 with A01)', async () => {
    await page.goto(`${origin}/applicant/apply?campaignId=sab-2026&positionId=p-content`)
    await statement.fill('Applying again.')
    await chooseWindows(page)
    await cv.setInputFiles(file('again.pdf'))
    await submit.click()
    await page.getByRole('link', { name: 'Open existing application A01' }).waitFor()
  })
  await check('C5', 'layout at 360/768/1280', async () => {
    await page.goto(origin + route)
    await layout(page, 'c5')
  })
  await check('C5', 'loading, error and Retry', () =>
    states(page, '**/api/campaigns/sab-2026', route, () => page.getByRole('button', { name: 'Submit application' })),
  )
  await page.context().close()
}

async function c6() {
  const page = await pageFor('studentA', '/applicant/applications')
  await check('C6', 'the list shows only own applications A01, A02, A14', async () => {
    await page.getByRole('link', { name: 'View A14' }).waitFor()
    assert.deepEqual(await page.getByRole('link', { name: /^View A/ }).allInnerTexts(), [
      'View A01',
      'View A02',
      'View A14',
    ])
  })
  await check('C6', 'list layout at 360/768/1280', () => layout(page, 'c6-list'))
  await check('C6', 'detail opens by route, no internal note, CV downloads the same bytes', async () => {
    await page.goto(`${origin}/applicant/applications/A14`)
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download CV' }).click(),
    ])
    assert.deepEqual(fs.readFileSync(await download.path()), pdf)
    await page.goto(`${origin}/applicant/applications/A01`)
    await page.getByRole('heading', { name: /A01/ }).waitFor()
    assert.equal(await page.getByText('Check portfolio examples').count(), 0)
  })
  await check('C6', 'detail layout at 360/768/1280', () => layout(page, 'c6-detail'))
  await check('C6', "another applicant's application is refused with the server's reason", async () => {
    await page.goto(`${origin}/applicant/applications/A13`)
    await page.getByText('You may not access this resource.').waitFor()
  })
  await check('C6', 'a failed load shows Retry, and Retry loads the data', async () => {
    await page.route('**/api/applications', (r) => r.abort())
    await page.goto(`${origin}/applicant/applications`)
    await page.getByRole('button', { name: /Retry|Try again/ }).waitFor()
    await page.unroute('**/api/applications')
    await page.getByRole('button', { name: /Retry|Try again/ }).click()
    await page.getByRole('link', { name: 'View A01' }).waitFor()
  })
  await page.context().close()
}

async function c7() {
  const page = await pageFor('exec', '/executive/applications')
  const open = (id) => page.goto(`${origin}/executive/applications?campaignId=sab-2026&applicationId=${id}`)
  await check('C7', 'statistics are the server counts', async () => {
    const stats = await call('applications/statistics?campaignId=sab-2026')
    const text = await page.locator('.screening-counts').innerText()
    for (const n of [stats.totalApplications, stats.byStatus.submitted, stats.byStatus.shortlisted])
      assert(text.includes(String(n)), `${n} in ${text}`)
    assert.equal(stats.totalApplications, 14)
  })
  await check('C7', 'search finds a name without accents; filters go to the server', async () => {
    await page.getByLabel('Search applications').fill('nguyen hoai an')
    await page.getByRole('button', { name: 'View A02' }).waitFor()
    await page.getByRole('button', { name: 'View A03' }).waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await page.getByLabel('Screening status').selectOption('submitted')
    await page.getByRole('button', { name: 'View A12' }).waitFor()
    await page.getByRole('button', { name: 'View A01' }).waitFor({ state: 'detached' })
  })
  await check('C7', 'Export CSV downloads the server file', async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ])
    const csv = fs.readFileSync(await download.path(), 'utf8')
    assert(csv.includes('"A12"') && !csv.includes('"A01"'), csv.slice(0, 200))
  })
  await check('C7', 'protected CV loads in the drawer', async () => {
    await open('A14')
    await page.getByRole('button', { name: 'Load CV' }).click()
    await page.getByRole('link', { name: 'Open CV PDF in new tab' }).waitFor()
    assert.match(await page.locator('iframe.screening-cv').getAttribute('src'), /^blob:/)
  })
  await check('C7', 'drawer layout at 360/768/1280, never covering the list', async () => {
    await open('A12')
    await layout(page, 'c7')
  })
  await check('C7', 'Save Changes stores the note on that application only', async () => {
    await open('A12')
    const note = page.getByLabel('Private to the Executive')
    await note.fill('x'.repeat(2001))
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await page.getByText('Use at most 2,000 characters').waitFor()
    await note.fill('Ask about weekend availability.')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await page.getByText('Internal note saved.').waitFor()
    assert.equal((await call('applications/A12')).application.note, 'Ask about weekend availability.')
    assert.equal((await call('applications/A01')).application.note, 'Check portfolio examples at interview.')
  })
  await check('C7', 'Shortlist Candidate changes one application and updates the list', async () => {
    const before = (await call('applications/A02')).application
    await page.getByRole('button', { name: 'Shortlist Candidate' }).click()
    await page.getByText('A12: screening decision saved.').waitFor()
    assert.equal((await call('applications/A12')).application.status, 'shortlisted')
    assert.deepEqual((await call('applications/A02')).application, before)
  })
  await check('C7', 'Reject Candidate with a public reason', async () => {
    for (const id of ['A13', 'A14']) {
      await open(id)
      await page.getByLabel('Public rejection reason (optional)').fill('The team is full.')
      await page.getByRole('button', { name: 'Reject Candidate' }).click()
      await page.getByText(`${id}: screening decision saved.`).waitFor()
      assert.equal((await call(`applications/${id}`)).application.status, 'rejected')
    }
  })
  await check('C7', 'loading, error and Retry', () =>
    states(
      page,
      (url) => url.pathname === '/api/applications',
      '/executive/applications?campaignId=sab-2026',
      () => page.getByRole('button', { name: 'View A01' }),
    ),
  )
  await page.context().close()
}

// 06-assessments.md preparation: the Confirmed schedule C10 needs.
async function confirmSchedule() {
  const { setup } = await call('executive/campaigns/sab-2026/interview-setup')
  setup.assignments.find((x) => x.interviewerId === 'u-int-events').availability[0].end = '2026-11-07T11:20:00+07:00'
  const { interviewDate, interviewWindows, slotMinutes, roomIds, assignments } = setup
  await call('executive/campaigns/sab-2026/close-applications', { method: 'POST' })
  await call('executive/campaigns/sab-2026/interview-setup', {
    method: 'PUT',
    body: { interviewDate, interviewWindows, slotMinutes, roomIds, assignments },
  })
  await call('campaigns/sab-2026/schedule/generate', {
    method: 'POST',
    body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 },
    expected: 201,
  })
  const row = (applicationId, hm, interviewerId, roomId) => ({
    applicationId,
    start: `2026-11-07T${hm}:00+07:00`,
    interviewerId,
    roomId,
  })
  await call('campaigns/sab-2026/schedule', {
    method: 'PATCH',
    body: { rows: [row('A02', '09:40', 'u-int-comms', 'r-a'), row('A08', '11:00', 'u-int-events', 'r-a')] },
  })
  await call('campaigns/sab-2026/schedule/confirm', { method: 'POST' })
}

async function c10() {
  const page = await pageFor('int-content', '/interviewer/interviews')
  await check('C10', 'before Confirm the interviewer sees the empty state', async () => {
    await page.getByText('No assigned Confirmed interviews').waitFor()
  })
  await confirmSchedule()
  await check('C10', 'only own Confirmed interviews are listed', async () => {
    await page.reload()
    await page.getByRole('link', { name: 'View interview A01' }).waitFor()
    assert.equal(await page.getByRole('link', { name: 'View interview A02' }).count(), 0)
  })
  await check('C10', 'list layout at 360/768/1280', () => layout(page, 'c10-list'))
  await check('C10', 'the assigned CV opens through the protected route', async () => {
    await page.goto(`${origin}/interviewer/interviews/I-A01`)
    await page.getByRole('button', { name: 'Load CV' }).click()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Download CV (PDF)' }).click(),
    ])
    assert(
      fs
        .readFileSync(await download.path())
        .subarray(0, 5)
        .equals(Buffer.from('%PDF-')),
    )
  })
  await check('C10', 'form text matches contract 06 (no end-time rule on the server)', async () => {
    await page.getByLabel('Written assessment (required)').waitFor()
    assert.equal(await page.getByText('after the interview ends').count(), 0)
  })
  await check('C10', 'assessment layout at 360/768/1280', () => layout(page, 'c10-detail'))
  await check('C10', 'validation, one submission, still there after reload', async () => {
    await page.getByRole('button', { name: 'Submit Assessment' }).click()
    await page.locator('#assessment-comment-error').waitFor()
    await page.getByLabel('Written assessment (required)').fill('Clear writing samples.')
    await page.getByLabel('Fit').fill('4')
    await page.getByLabel('Recommendation (optional)').selectOption('pass')
    await page.getByRole('button', { name: 'Submit Assessment' }).click()
    await page.getByText('Assessment submitted.').waitFor()
    await page.reload()
    await page.getByText('Clear writing samples.').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Submit Assessment' }).count(), 0)
  })
  await check('C10', 'an unassigned interview is refused', async () => {
    await page.goto(`${origin}/interviewer/interviews/I-A02`)
    await page.getByText('You may not access this resource.').first().waitFor()
  })
  await check('C10', 'C7 is read-only after Confirm', async () => {
    const exec = await pageFor('exec', '/executive/applications')
    await exec.goto(`${origin}/executive/applications?campaignId=sab-2026&applicationId=A01`)
    await exec.getByText('Review is read-only.').waitFor()
    assert(await exec.getByRole('button', { name: 'Save Changes' }).isDisabled())
    await exec.context().close()
  })
  await check('C10', 'loading, error and Retry', () =>
    states(page, '**/api/interviews', '/interviewer/interviews', () =>
      page.getByRole('link', { name: 'View interview A01' }),
    ),
  )
  await check('C10', 'a refused token returns to sign-in with the reason', async () => {
    await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('clubflow.auth'))
      localStorage.setItem('clubflow.auth', JSON.stringify({ ...saved, token: `${saved.token}x` }))
    })
    await page.goto(`${origin}/interviewer/interviews`)
    await page.getByText('Your session is not valid. Sign in again.').waitFor()
    await page.getByRole('heading', { name: 'Sign in' }).waitFor()
  })
  await page.context().close()
}

async function main() {
  const seeded = spawnSync(process.execPath, ['src/seed.js'], { cwd: serverDir, env, encoding: 'utf8' })
  if (seeded.status !== 0) throw new Error(seeded.stderr)
  start(['src/server.js'], serverDir)
  start(['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], client)
  await ready(`${api}/campaigns`)
  await ready(origin)
  browser = await chromium.launch()
  for (const part of [c5, c6, c7, c10]) await part()
  const failed = results.filter((r) => r.status === 'FAIL')
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ results, pageErrors }, null, 1))
  console.log(`${results.length - failed.length}/${results.length} passed; page errors ${pageErrors.length}; ${out}`)
  for (const f of failed) console.log(JSON.stringify(f))
  process.exitCode = failed.length || pageErrors.length ? 1 : 0
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(async () => {
    await browser?.close()
    for (const child of children) child.kill()
    fs.writeFileSync(path.join(out, 'server.log'), serverLog)
  })
