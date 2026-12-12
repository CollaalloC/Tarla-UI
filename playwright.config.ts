import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5179'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL,
    viewport: { width: 1360, height: 860 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5179 --strictPort',
    url: baseURL,
    reuseExistingServer: process.env.REUSE_SERVER === '1',
  },
})
