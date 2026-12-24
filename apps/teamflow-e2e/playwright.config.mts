import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

// With BASE_URL the tests use an app that is already running there.
const BASE_URL = process.env['BASE_URL'];
const LOCAL_URL = 'http://localhost:4200';

const DESKTOP = { width: 1366, height: 650 };

/**
 * The tests answer the API themselves (`src/support/fake-api.ts`): they need
 * the app, but neither the backend nor a database.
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
      use: { ...devices['Pixel 5'], viewport: { width: 360, height: 800 } },
    },
  ],
});
