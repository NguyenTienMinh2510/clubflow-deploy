// Drives the built client served by the real server on a throwaway database (README.md → End-to-end tests).
import { defineConfig, devices } from '@playwright/test'

// The run DROPS every table, so it never falls back to DATABASE_URL.
const databaseUrl = process.env.E2E_DATABASE_URL
if (!databaseUrl) throw new Error('Set E2E_DATABASE_URL to an empty throwaway database: its tables are dropped.')

const port = Number(process.env.E2E_PORT ?? 3197)

export default defineConfig({
  testDir: 'tests',
  // One database: the files run one after the other
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${port}`,
    timezoneId: 'Asia/Ho_Chi_Minh',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node src/seed.js && node src/server.js',
    cwd: '../server',
    url: `http://localhost:${port}/api/campaigns`,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: databaseUrl,
      JWT_SECRET: 'e2e-only-not-a-secret', // EXAMPLE
      PORT: String(port),
      APP_TODAY: '2026-10-20T10:00:00+07:00',
      GOOGLE_CLIENT_ID: '',
    },
  },
})
