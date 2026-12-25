import { NEW_TOKEN } from './support/fake-api';
import { places } from './support/layout';
import { expect, test } from './support/test';

test('the account menu opens the tokens', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'API tokens' }).click();
  await expect(page).toHaveURL('/tokens');
  await expect(page.getByText('You have no tokens')).toBeVisible();
  await expect(
    page.getByRole('navigation').locator('[aria-current=page]'),
  ).toHaveCount(0);
});

test('a new token is shown once', async ({ page, api }) => {
  await page.goto('/tokens');
  await page.getByRole('button', { name: 'New token' }).click();
  await expect(page.getByRole('radio', { name: 'Program' })).toBeFocused();
  await page.getByLabel('Name').fill('Release notes');
  await page.getByLabel('Permission').selectOption('Read and write');
  await page.getByRole('button', { name: 'Create token' }).click();

  await expect(
    page.getByRole('heading', { name: 'Copy “Release notes” now' }),
  ).toBeFocused();
  await expect(page.getByText(NEW_TOKEN, { exact: true })).toBeVisible();
  const { origin } = new URL(page.url());
  await expect(page.getByText(`curl "${origin}/api/v1/`)).toContainText(
    `Bearer ${NEW_TOKEN}`,
  );
  expect(api.tokens[0].scope).toBe('READ_WRITE');

  await page.reload();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText(NEW_TOKEN)).toHaveCount(0);
});

test('copies the token, or leaves it selected', async ({
  page,
  browserName,
}) => {
  // The others do not let a test read the clipboard.
  const canRead = browserName === 'chromium';
  if (canRead) {
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
  }
  await page.goto('/tokens');
  await page.getByRole('button', { name: 'New token' }).click();
  await page.getByLabel('Name').fill('Release notes');
  await page.getByRole('button', { name: 'Create token' }).click();
  const copy = page.getByRole('button', { name: 'Copy: Your token' });
  await copy.click();
  await expect(copy).toHaveText(/Copied/);
  if (canRead) {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      NEW_TOKEN,
    );
  }

  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
  });
  await page.getByRole('button', { name: 'Copy: Try it' }).click();
  await expect(page.getByText('It is selected')).toBeVisible();
  expect(await page.evaluate(() => getSelection()?.toString())).toContain(
    'curl ',
  );
});

test('revoking asks first', async ({ page, api }) => {
  api.addToken();
  api.addToken({ name: 'Release notes', scope: 'READ_WRITE' });
  await page.goto('/tokens');
  await page.getByRole('button', { name: 'Revoke Release notes' }).click();
  await page.keyboard.press('Escape');
  expect(api.tokens).toHaveLength(2);

  await page.getByRole('button', { name: 'Revoke Release notes' }).click();
  await page.getByRole('button', { name: 'Revoke', exact: true }).click();
  await expect(page.getByText('Release notes was revoked')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Revoke Weekly report' }),
  ).toBeFocused();
  expect(api.tokens).toHaveLength(1);
});

test('nothing moves when the tokens arrive', async ({ page, api }) => {
  api.addToken();
  api.addToken({ name: 'Release notes', scope: 'READ_WRITE' });
  const release = api.holdLists();
  await page.goto('/tokens');
  const title = page.getByRole('heading', { name: 'API tokens', level: 1 });
  const fixed = [title, page.getByRole('button', { name: 'New token' })];
  const skeletons = page.locator('.tokens__skeleton');
  await expect(title).toBeVisible();
  const before = await places(...fixed, skeletons, skeletons.nth(1));
  release();
  const rows = page.getByRole('listitem');
  await expect(rows).toHaveCount(2);
  expect(await places(...fixed, rows, rows.nth(1))).toEqual(before);
});

test('a token for an assistant tells how to connect it', async ({ page }) => {
  await page.goto('/tokens');
  await page.getByRole('button', { name: 'New token' }).click();
  await page.getByRole('radio', { name: 'AI assistant' }).check();
  await expect(page.getByText('proposals until you accept them')).toBeVisible();
  await page.getByLabel('Name of the assistant').fill('Claude');
  await page.getByRole('button', { name: 'Create token' }).click();

  const { origin } = new URL(page.url());
  const header = `Authorization: Bearer ${NEW_TOKEN}`;
  await expect(
    page.getByText(`${origin}/api/mcp`, { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(header, { exact: true })).toBeVisible();
  const command = page.getByText('claude mcp add');
  await expect(command).toContainText(`${origin}/api/mcp`);
  await expect(command).toContainText(`--header "${header}"`);
  for (const name of ['Command for Claude Code', 'MCP server address']) {
    await expect(
      page.getByRole('button', { name: `Copy: ${name}` }),
    ).toBeVisible();
  }
  await expect(page.getByText('Try it')).toHaveCount(0);

  await page.getByRole('button', { name: 'I have copied it' }).click();
  await expect(page.getByText(NEW_TOKEN)).toHaveCount(0);
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Claude' }),
  ).toContainText('AI assistant');
});
