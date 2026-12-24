import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

// With BASE_URL the tests use an app that is already running there.
const BASE_URL = process.env['BASE_URL'];
const LOCAL_URL = 'http://localhost:4200';

const DESKTOP = { width: 1366, height: 650 };
const PHONE = { width: 360, height: 800 };

// WebKit needs system libraries that not every Linux has. The official image of
// Playwright brings them, and it is the one that sets this path.
const IS_PLAYWRIGHT_IMAGE =
  process.env['PLAYWRIGHT_BROWSERS_PATH'] === '/ms-playwright';

const WEBKIT_PROJECTS = [
  {
    name: 'webkit',
    grepInvert: /@phone/,
    use: { ...devices['Desktop Safari'], viewport: DESKTOP },
  },
  {
    name: 'webkit-phone',
    grepInvert: /@desktop/,
    use: { ...devices['iPhone 13'], viewport: PHONE },
  },
];

/**
 * The tests answer the API themselves (`src/support/fake-api.ts`): they need
 * the app, but neither the backend nor a database.
 *
 * WebKit only runs inside the official image of Playwright, whose version must
 * match the installed one.
 *
 * A test runs everywhere unless its title says `@desktop` or `@phone`.
 */
export default defineConfig({
  ...nxE2EPreset(import.meta.dirname, { testDir: './src' }),
  use: {
    baseURL: BASE_URL || LOCAL_URL,
    trace: 'on-first-retry',
  },
  webServer: BASE_URL
    ? undefined
    : {
        command: 'bun nx run teamflow:serve',
        url: LOCAL_URL,
        reuseExistingServer: true,
        cwd: workspaceRoot,
      },
  projects: [
    {
      name: 'chromium',
      grepInvert: /@phone/,
      use: { ...devices['Desktop Chrome'], viewport: DESKTOP },
    },
    {
      name: 'firefox',
      grepInvert: /@phone/,
      use: { ...devices['Desktop Firefox'], viewport: DESKTOP },
    },
    {
      name: 'phone',
      grepInvert: /@desktop/,
      use: { ...devices['Pixel 5'], viewport: PHONE },
    },
    ...(IS_PLAYWRIGHT_IMAGE ? WEBKIT_PROJECTS : []),
  ],
});
