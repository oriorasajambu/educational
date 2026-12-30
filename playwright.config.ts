import { defineConfig, devices } from '@playwright/test';

const inCi = Boolean(process.env.CI);
const url = 'http://localhost:4173/educational/';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: inCi,
  retries: inCi ? 1 : 0,
  reporter: inCi ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  // A step that hangs is named after 10 seconds, instead of the whole test after 30.
  use: { baseURL: url, trace: 'on-first-retry', actionTimeout: 10_000 },
  // The game is played sideways, on Android phones, iPhones and classroom panels.
  projects: [
    { name: 'android-phone', use: { ...devices['Pixel 7 landscape'], locale: 'id-ID' } },
    { name: 'iphone', use: { ...devices['iPhone 14 landscape'], locale: 'en-US' } },
    {
      name: 'classroom-panel',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 2,
        hasTouch: true,
        locale: 'id-ID',
      },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: !inCi,
  },
});
