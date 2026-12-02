import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/app.spec.mjs',
  workers: 1,
  retries: 0,
  timeout: 20_000,
  reporter: './tests/report.mjs',
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'node tests/server.mjs',
    url: baseURL + '/stats.html',
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'ignore',
  },
})
