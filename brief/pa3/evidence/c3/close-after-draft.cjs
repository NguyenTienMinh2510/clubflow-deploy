// Run at the repository root against its built preview. No router adapter or seed override.
// PLAYWRIGHT_MODULE points to an existing Playwright installation; CHROME_BIN is optional.
// Example: PREVIEW_URL=http://127.0.0.1:5191 node <this file>
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const net = require('node:net')
const { spawn } = require('node:child_process')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function freePort() {
  const socket = net.createServer()
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve))
  const port = socket.address().port
  await new Promise(resolve => socket.close(resolve))
  return port
}
async function run() {
  const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:5191'
  const port = await freePort()
  const child = spawn(process.execPath, ['mock/server.mjs'], {
    cwd: process.cwd(), windowsHide: true,
    env: { ...process.env, PORT: String(port), MOCK_MODE: 'normal' },
  })
  const base = `http://127.0.0.1:${port}`
  let browser, context
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Mock startup timed out')), 10000)
      child.stdout.on('data', chunk => { if (String(chunk).includes('ClubFlow mock')) { clearTimeout(timeout); resolve() } })
      child.on('error', error => { clearTimeout(timeout); reject(error) })
      child.on('exit', code => { if (code) { clearTimeout(timeout); reject(new Error(`Mock exited ${code}`)) } })
    })
    const account = JSON.parse(fs.readFileSync('mock/data/users.json', 'utf8')).find(user => user.role === 'executive')
    const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: account.email, password: account.password }) })
    assert.equal(login.status, 200)
    const auth = await login.json()
    async function read(endpoint) {
      const response = await fetch(base + endpoint, { headers: { Authorization: `Bearer ${auth.token}` } })
      assert.equal(response.status, 200)
      return response.json()
    }
    const campaign = (await read('/api/campaigns')).campaigns[0]
    assert.ok(campaign.acceptingApplications)
    const id = encodeURIComponent(campaign.id)
    const publicPath = `/api/campaigns/${id}`
    const detailPath = `/api/executive/campaigns/${id}`
    const appsPath = `/api/applications?campaignId=${id}&pageSize=100`
    const beforeApplications = await read(appsPath)
    const draftName = campaign.name + ' — unpublished Close regression'
    browser = await chromium.launch({ headless: true, ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) })
    context = await browser.newContext({ viewport: { width: 768, height: 1000 }, storageState: {
      cookies: [], origins: [{ origin, localStorage: [{ name: 'clubflow.auth', value: JSON.stringify(auth) }] }],
    } })
    await context.route('**/api/**', async route => {
      const url = new URL(route.request().url())
      try { await route.fulfill({ response: await route.fetch({ url: base + url.pathname + url.search }) }) }
      catch (error) { if (!/disposed|closed/.test(error.message)) throw error }
    })
    const page = await context.newPage()
    await page.goto(`${origin}/executive/campaigns/${id}/edit`)
    await page.getByLabel('Campaign name', { exact: true }).fill(draftName)
    const [saved] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === detailPath + '/draft' && response.request().method() === 'PUT'),
      page.getByRole('button', { name: 'Save as Draft', exact: true }).click(),
    ])
    assert.equal(saved.status(), 200)
    const editable = (await saved.json()).campaign
    assert.equal(editable.status, 'draft')
    assert.equal(editable.acceptingApplications, true)
    await page.waitForLoadState('networkidle')
    const afterSave = await page.getByRole('button', { name: 'Close Applications', exact: true }).count()
    await page.reload()
    await page.getByLabel('Campaign name', { exact: true }).waitFor()
    await page.waitForLoadState('networkidle')
    assert.equal(await page.getByLabel('Campaign name', { exact: true }).inputValue(), draftName)
    const afterReload = await page.getByRole('button', { name: 'Close Applications', exact: true }).count()
    assert.equal((await read(publicPath)).campaign.name, campaign.name)
    assert.deepEqual([afterSave, afterReload], [1, 1], 'Close must remain available for the accepting public campaign despite working-draft status')
    await page.getByRole('button', { name: 'Close Applications', exact: true }).click()
    const [closed] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === detailPath + '/close-applications'),
      page.getByRole('button', { name: 'Confirm close', exact: true }).click(),
    ])
    assert.equal(closed.status(), 200)
    const published = (await read(publicPath)).campaign
    assert.equal(published.name, campaign.name)
    assert.equal(published.closesAt, campaign.closesAt)
    assert.equal(published.acceptingApplications, false)
    assert.ok(published.closedEarlyAt)
    assert.equal((await read(detailPath)).campaign.name, draftName)
    assert.deepEqual(await read(appsPath), beforeApplications)
    await page.reload()
    await page.getByText('Applications have been closed. Campaign configuration is read-only.', { exact: true }).waitFor()
    assert.ok(await page.getByRole('button', { name: 'Publish Campaign', exact: true }).isDisabled())
    console.log('PASS: Save Draft -> reload -> Close; public name, working draft, closesAt and applications preserved; read-only after reload.')
  } finally {
    if (context) { await context.unrouteAll({ behavior: 'wait' }); await context.close() }
    if (browser) await browser.close()
    child.kill()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
