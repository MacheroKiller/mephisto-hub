import { test as base } from '@playwright/test';
import { FakeApi } from './fake-api';

export { expect } from '@playwright/test';

/** The page starts logged in, and `api` is the backend it talks to. */
export const test = base.extend<{ api: FakeApi }>({
  api: [
    async ({ page }, use) => {
      const api = new FakeApi();
      await api.install(page);
      await use(api);
    },
    { auto: true },
  ],
});
