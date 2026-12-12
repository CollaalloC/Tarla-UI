import { defineConfig, devices, type Project } from '@playwright/test'

// Test the actual bundle on its own port. Never attach integration tests to a running user session.
const port = 5197
const baseURL = 'http://127.0.0.1:' + port
const desktop = { viewport: { width: 1360, height: 860 } }
const live = process.env.TARLA_TEST_LIVE === '1'
const installed = process.env.TARLA_BROWSER
const projects: Project[] = installed ? [
  { name: installed, use: { ...desktop, browserName: 'chromium', channel: installed } },
] : [
  { name: 'chromium', use: { ...desktop, browserName: 'chromium', launchOptions: { executablePath: process.env.CHROMIUM_PATH } } },
  { name: 'firefox', use: { ...desktop, browserName: 'firefox' } },
  { name: 'webkit', use: { ...desktop, browserName: 'webkit' } },
  { name: 'android', use: { ...devices['Pixel 9'] }, testMatch: /phone\.spec\.ts/ },
  { name: 'iphone', use: { ...devices['iPhone 16 Pro'] }, testMatch: /phone\.spec\.ts/ },
  { name: 'ipad', use: { ...devices['iPad Pro 11'] }, testMatch: /tablet\.spec\.ts/ },
]
export default defineConfig({
  testDir: 'tests',
  testMatch: /workspace\.spec\.ts/,
  projects: live ? projects.map(project => ({ ...project, testMatch: /live\.spec\.ts/ })) : projects,
  // Hosted Windows runners cold-start three browser engines on limited CPUs.
  workers: live || (process.env.CI && process.platform === 'win32') ? 1 : 3,
  timeout: process.env.CI ? 60000 : 30000,
  expect: { timeout: process.env.CI ? 15000 : 5000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI && !live ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    locale: 'zh-CN',
    screenshot: live ? 'off' : 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})
