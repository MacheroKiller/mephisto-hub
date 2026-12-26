import { Page } from '@playwright/test';
import { CODE, PASSWORD } from './support/fake-api';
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

  await page.getByLabel('Your name').fill('Maya Chen');
  await page.getByLabel('Username').fill('maya');
  await page.getByLabel('Email').fill('maya@example.com');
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
  await expect(page.getByText('Write an email, such as')).toBeVisible();
  await expect(page.getByText('Use 10 characters or more')).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeFocused();

  await page.getByLabel('Your name').fill('Tomás Okafor');
  await username.fill('Tomas');
  await page.getByLabel('Email').fill('tomas@example.com');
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

test('a new email waits for its code without getting in the way', async ({
  page,
  api,
}) => {
  api.email.pendingEmail = 'maya@example.com';
  await page.goto('/');
  const notice = page.getByRole('region', { name: 'Confirm your email' });
  await expect(notice).toContainText('maya@example.com');

  await notice.getByRole('button', { name: 'Send it again' }).click();
  await expect(page.getByText('We sent another code')).toBeVisible();
  api.wait = 'You can ask for another code in 42 seconds.';
  await notice.getByRole('button', { name: 'Send it again' }).click();
  await expect(page.getByText('in 42 seconds')).toBeVisible();
  api.wait = null;

  await notice.getByRole('button', { name: 'Write the code' }).click();
  const dialog = page.getByRole('dialog', { name: 'Confirm your email' });
  const code = dialog.getByLabel('Code');
  await expect(code).toBeFocused();
  await code.fill('000000');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await expect(dialog.getByText('not valid or has expired')).toBeVisible();
  await expect(code).toBeFocused();
  await code.fill(' 042 917 ');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await expect(dialog).toBeHidden();
  await expect(notice).toBeHidden();
  await expect(page.getByText('Email confirmed')).toBeVisible();
});

test('the email changes from the menu, with the password', async ({
  page,
  api,
}) => {
  api.email.email = 'maya@example.com';
  await page.goto('/');
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'Email' }).click();

  const change = page.getByRole('dialog', { name: 'Change your email' });
  const password = change.getByLabel('Current password', { exact: true });
  await expect(change.getByLabel('New email')).toBeFocused();
  await expect(change).toContainText('maya@example.com');
  await change.getByLabel('New email').fill('new@example.com');
  await password.fill('not this one');
  await change.getByRole('button', { name: 'Send code' }).click();
  await expect(change.getByText('That is not your current')).toBeVisible();
  await expect(password).toBeFocused();
  await password.fill(PASSWORD);
  await change.getByRole('button', { name: 'Send code' }).click();

  const confirm = page.getByRole('dialog', { name: 'Confirm your email' });
  await expect(confirm).toContainText('new@example.com');
  await expect(confirm.getByLabel('Code')).toBeFocused();
  expect(api.email.email, 'the previous one works meanwhile').toBe(
    'maya@example.com',
  );
  await confirm.getByRole('button', { name: 'Use another email' }).click();
  await expect(change.getByLabel('New email')).toBeFocused();
  await expect(password, 'nothing written stays').toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(change).toBeHidden();
});

test('a forgotten password changes with a code of the email', async ({
  page,
  api,
}) => {
  api.email.email = 'maya@example.com';
  api.addToken();
  await logOut(page);
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page).toHaveURL('/forgot-password');
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByText('Write an email, such as')).toBeVisible();
  await page.getByLabel('Email').fill('maya@example.com');
  await page.getByRole('button', { name: 'Send code' }).click();

  await expect(page.getByText('If that email belongs')).toBeVisible();
  const code = page.getByLabel('Code');
  await code.fill('000000');
  await page.getByLabel('New password', { exact: true }).fill(PASSWORD + '!');
  await page.getByLabel('Also revoke all my API tokens').check();
  const change = page.getByRole('button', { name: 'Change password' });
  await change.click();
  await expect(page.getByText('not valid or has expired')).toBeVisible();
  await expect(code).toBeFocused();
  await page.getByRole('button', { name: 'Send another code' }).click();
  await expect(page.getByText('we sent another code')).toBeVisible();
  expect(api.recoveries).toHaveLength(2);

  await code.fill(CODE);
  await change.click();
  await expect(
    page.getByRole('heading', { name: 'Password changed' }),
  ).toBeVisible();
  await expect(page.getByText('your API tokens are revoked')).toBeVisible();
  expect(api.tokens).toHaveLength(0);
  await page.getByRole('link', { name: 'Go to my board' }).click();
  await expect(page).toHaveURL('/');
});

test('the recovery says the same with an email that has no account', async ({
  page,
  api,
}) => {
  api.email.email = 'maya@example.com';
  await logOut(page);
  const texts: string[] = [];
  for (const email of ['maya@example.com', 'nobody@example.com']) {
    await page.goto('/forgot-password');
    await page.getByLabel('Email').fill(email);
    await page.getByRole('button', { name: 'Send code' }).click();
    await page.getByLabel('Code').fill('000000');
    await page.getByLabel('New password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByText('not valid or has expired')).toBeVisible();
    texts.push(
      (await page.getByRole('main').innerText()).replaceAll(email, ''),
    );
  }
  expect(texts[0]).toBe(texts[1]);

  api.wait = 'You can ask for another code in 42 seconds.';
  await page.getByRole('button', { name: 'Send another code' }).click();
  await expect(page.getByText('in 42 seconds')).toBeVisible();
});

test('a server that sends no emails does not offer what needs them', async ({
  page,
  api,
}) => {
  api.email.available = false;
  await page.goto('/');
  await page.getByRole('button', { name: 'Account' }).click();
  await expect(
    page.getByRole('menuitem', { name: 'Change password' }),
  ).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Email' })).toBeHidden();
  await page.getByRole('menuitem', { name: 'Log out' }).click();

  const options = page.waitForResponse('**/auth/options');
  await page.reload();
  await options;
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Forgot password?' }),
  ).toBeHidden();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByLabel('Username')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeHidden();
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

test('the recovery and the notice fit the width of the screen', async ({
  page,
  api,
}) => {
  const email = `${'a-very-long-name-'.repeat(3)}@example.com`;
  api.email.pendingEmail = email;
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Confirm your email' }),
  ).toBeVisible();
  await expectToFit(page);
  await logOut(page);
  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByLabel('Code')).toBeVisible();
  await expectToFit(page);
});
