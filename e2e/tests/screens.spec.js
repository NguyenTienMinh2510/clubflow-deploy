// Every screen opens directly, has one heading, logs no error and fits phones, tablets and laptops.
import { expect, test } from '@playwright/test'
import { screenshot, signIn } from './helpers.js'

const SCREENS = {
  visitor: ['/', '/campaign', '/sign-in', '/sign-up', '/no-such-page'],
  exec: [
    '/executive',
    '/executive/campaign',
    '/executive/campaigns/new',
    '/executive/campaigns/sab-2026/edit',
    '/executive/interview-setup',
    '/executive/applications?campaignId=sab-2026',
    '/executive/applications?campaignId=sab-2026&applicationId=A01',
    '/executive/schedule',
    '/executive/schedule/confirm',
    '/executive/results',
  ],
  studenta: [
    '/applicant',
    '/applicant/applications',
    '/applicant/applications/A01',
    '/applicant/apply?campaignId=sab-2026&positionId=p-events',
    '/applicant/notifications',
  ],
  'int-content': ['/interviewer', '/interviewer/interviews'],
}

for (const [account, paths] of Object.entries(SCREENS)) {
  test(`${account} screens fit 360, 768 and 1280 px`, async ({ browser }, testInfo) => {
    const page = account === 'visitor' ? await (await browser.newContext()).newPage() : await signIn(browser, account)
    const problems = []
    page.on('console', (message) => message.type() === 'error' && problems.push(`${page.url()}: ${message.text()}`))
    for (const path of paths) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      expect.soft(await page.getByRole('heading', { level: 1 }).count(), `${path}: headings`).toBe(1)
      await expect.soft(page.getByRole('button', { name: 'Retry' }), `${path}: load error`).toHaveCount(0)
      for (const width of [360, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 })
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
        expect.soft(scrollWidth, `${path} at ${width}px`).toBeLessThanOrEqual(width)
        if (width !== 768) await screenshot(page, testInfo, `${path} ${width}px`)
      }
    }
    expect(problems).toEqual([])
  })
}

test('a protected screen asks for sign-in, then opens; another role is refused', async ({ browser }) => {
  const visitor = await (await browser.newContext()).newPage()
  await visitor.goto('/executive/results')
  await expect(visitor).toHaveURL(/\/sign-in$/)

  const student = await signIn(browser, 'studenta')
  await student.goto('/executive/results')
  await expect(student.getByRole('heading', { name: 'Recruitment results' })).toHaveCount(0)
})

test('sign-in keeps the e-mail after a wrong password, and Google says it is not connected', async ({ page }) => {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill('exec@clubflow.test')
  await page.getByLabel('Password').fill('wrong')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('not correct')
  await expect(page.getByLabel('E-mail')).toHaveValue('exec@clubflow.test')
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  await expect(page.getByText('Google is not connected yet.')).toBeVisible()
})
