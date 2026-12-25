import { Page } from '@playwright/test';
import { PASSWORD } from './support/fake-api';
import { expect, test } from './support/test';

async function logOut(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');
}

test('a new account starts on its board', async ({ page }) => {
  await logOut(page);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page).toHaveURL('/signup');
  await expect(page.getByText('nobody can recover it')).toBeVisible();

  await page.getByLabel('Your name').fill('Maya Chen');
  await page.getByLabel('Username').fill('maya');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: 'Account' })).toBeVisible();

  await page.goto('/signup');
  await expect(page, 'it is only for who has no session').toHaveURL('/');
});

test('the sign-up tells what to change beside each field', async ({ page }) => {
  await logOut(page);
  await page.goto('/signup');
  const create = page.getByRole('button', { name: 'Create account' });
  const username = page.getByLabel('Username');
  const password = page.getByLabel('Password', { exact: true });

  await create.click();
  await expect(page.getByText('Enter the name that others')).toBeVisible();
  await expect(page.getByText('Use 3 to 30 letters')).toBeVisible();
  await expect(page.getByText('Use 10 characters or more')).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeFocused();

  await page.getByLabel('Your name').fill('Tomás Okafor');
  await username.fill('Tomas');
  await password.fill('password1234');
  await create.click();
  await expect(page.getByText('That username is taken')).toBeVisible();
  await expect(username).toBeFocused();

  await username.fill('tomas-2');
  await expect(page.getByText('That username is taken')).toBeHidden();
  await create.click();
  await expect(page.getByText('Too many people use that')).toBeVisible();
  await expect(password).toBeFocused();
  await expect(password).toHaveAttribute('aria-invalid', 'true');
});

test('the password can be read while it is written', async ({ page }) => {
  await logOut(page);
  await page.goto('/signup');
  const password = page.getByLabel('Password', { exact: true });
  await password.fill(PASSWORD);
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show: Password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue(PASSWORD);
  await page.getByRole('button', { name: 'Hide: Password' }).click();
  await expect(password).toHaveAttribute('type', 'password');
});

test('changing the password keeps this session and closes the others', async ({
  page,
  api,
  context,
}) => {
  api.addToken();
  api.add(['Retry failed webhooks']);
  const other = await context.newPage();
  await api.install(other);
  await other.goto('/');
  await page.goto('/');
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'Change password' }).click();

  const dialog = page.getByRole('dialog', { name: 'Change password' });
  const current = dialog.getByLabel('Current password', { exact: true });
  const change = dialog.getByRole('button', { name: 'Change password' });
  await expect(current).toBeFocused();
  await change.click();
  await expect(dialog.getByText('Enter your current password')).toBeVisible();
  await current.fill('not this one');
  await dialog.getByLabel('New password', { exact: true }).fill(PASSWORD + '!');
  await change.click();
  await expect(dialog.getByText('That is not your current')).toBeVisible();
  await expect(current).toBeFocused();
  await current.fill(PASSWORD);
  await dialog.getByLabel('Also revoke all my API tokens').check();
  await change.click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText('your tokens, revoked')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Retry failed webhooks' }),
  ).toBeVisible();
  expect(api.tokens).toHaveLength(0);

  // Another tab of the same browser takes the new session.
  await other.getByRole('link', { name: 'Backlog' }).click();
  await expect(other.getByRole('heading', { name: 'Backlog' })).toBeVisible();
  // Another browser does not: its token is of the previous version.
  api.sessionVersion++;
  await page.getByRole('link', { name: 'Backlog' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Your session expired')).toBeVisible();
});

test('a full account tells its limit', async ({ page, api }) => {
  api.full =
    'An account can have 5,000 stories at most, and there is no room for more.';
  await page.goto('/');
  await page.getByRole('button', { name: 'New story' }).click();
  await page.getByLabel('Title').fill('One more');
  await page.getByRole('button', { name: 'Create story' }).click();
  await expect(page.getByText('5,000 stories at most')).toBeVisible();
});

async function expectToFit(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(
    () => document.documentElement,
  );
  expect(scrollWidth).toBe(clientWidth);
}

test('the sign-up fits the width of the screen', async ({ page }) => {
  await logOut(page);
  await page.goto('/signup');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Use 3 to 30 letters')).toBeVisible();
  await expectToFit(page);
});

test('the members fit the width of the screen', async ({ page, api }) => {
  api.members[1].displayName = 'Wolfeschlegelsteinhausenbergerdorff'.repeat(2);
  await page.goto('/members');
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expectToFit(page);
});
