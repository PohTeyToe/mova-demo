import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:46122'
export default defineConfig({
  testDir: './tests',
  timeout: 120000,
  workers: 2,
  use: {
    baseURL,
    headless: true,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined }
  },
  projects: [
    { name: 'desktop', use: { viewport: {width: 1440, height: 900} } },
    { name: 'phone', use: { viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true } }
  ],
  webServer: { command: 'npm start', url: baseURL, reuseExistingServer: true }
})
