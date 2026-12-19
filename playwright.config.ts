import { defineConfig, devices } from '@playwright/test';

const VISUAL_REGRESSION_SPECS = /(cva-base-components|tactical-base-visual-regression|tactical-complex)\.spec\.ts/;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60 * 1000,
  expect: {
    timeout: 10000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.05,
      animations: 'disabled',
    },
  },
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? '100%' : '50%',
  reporter: process.env['CI']
    ? [['github'], ['html', { open: 'never' }]]
    : [['html', { open: 'never' }]],
  use: {
    actionTimeout: 15000,
    navigationTimeout: 30000,
    baseURL: 'http://localhost:3000/dexhelper/',
    // Capture traces/video only on CI retries so green runs skip software video/DOM recording overhead
    trace: process.env['CI'] ? 'on-first-retry' : 'off',
    video: process.env['CI'] ? 'on-first-retry' : 'off',
    screenshot: 'only-on-failure',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    launchOptions: {
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
    },
  },
  projects: [
    {
      name: 'Mobile Pixel 9',
      use: {
        ...devices['Pixel 7'], // Fallback base
        viewport: { width: 393, height: 852 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        defaultBrowserType: 'chromium',
        userAgent:
          'Mozilla/5.0 (Linux; Android 14; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
      },
    },
    {
      name: 'Desktop FullHD',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: 'Desktop 1440p',
      testMatch: VISUAL_REGRESSION_SPECS,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 2560, height: 1440 },
      },
    },
  ],
  webServer: {
    command: 'pnpm build --mode test && pnpm preview --port 3000',
    port: 3000,
    reuseExistingServer: !process.env['CI'],
    timeout: 120000,
  },
});
