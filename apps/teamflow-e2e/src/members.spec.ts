import { places } from './support/layout';
import { expect, test } from './support/test';

test('the owner adds people by their username', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Project/ }).click();
  await page.getByRole('menuitem', { name: 'Members' }).click();
  await expect(page).toHaveURL('/members');
  await expect(page.getByText('Northwind · 2 members')).toBeVisible();

  await page.getByRole('button', { name: 'Add member' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a member' });
  const username = dialog.getByLabel('Their username');
  const add = dialog.getByRole('button', { name: 'Add member' });
  await expect(username).toBeFocused();
  await add.click();
  await expect(dialog.getByText('Enter their username')).toBeVisible();
  await username.fill('nobody');
  await add.click();
  await expect(dialog.getByText('Nobody has the username')).toBeVisible();
  await username.fill('tomas');
  await add.click();
  await expect(dialog.getByText('already a member')).toBeVisible();
  await username.fill('ines');
  await add.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Inés Duarte is now a member')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(3);
});

test('removing somebody asks first', async ({ page, api }) => {
  await page.goto('/members');
  await expect(
    page.getByRole('button', { name: 'Leave' }),
    'the only owner has to stay',
  ).toHaveCount(0);
  const remove = page.getByRole('button', { name: 'Remove Tomás Okafor' });
  await remove.click();
  await page.keyboard.press('Escape');
  expect(api.members).toHaveLength(2);
  await remove.click();
  await page
    .getByRole('dialog', { name: 'Remove Tomás Okafor?' })
    .getByRole('button', { name: 'Remove' })
    .click();
  await expect(page.getByText('is no longer a member')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Members' })).toBeFocused();
});

test('a member only can leave', async ({ page, api }) => {
  api.me = api.members[1];
  await page.goto('/members');
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Add member' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Remove/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Leave the workspace' }).click();
  await page
    .getByRole('dialog', { name: 'Leave Northwind?' })
    .getByRole('button', { name: 'Leave' })
    .click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('You have no projects yet')).toBeVisible();
});

test('nothing moves when the members arrive', async ({ page, api }) => {
  const answer = api.holdLists();
  await page.goto('/members');
  const title = page.getByRole('heading', { name: 'Members' });
  const list = page.locator('.members__list');
  const row = page.locator('.members__item');
  await expect(row).toHaveCount(3);
  const before = await places(title, list, row);
  answer();
  await expect(page.getByRole('listitem')).toHaveCount(2);
  const after = await places(title, list, row);
  // The title gives room to the button, and the list has fewer rows.
  expect(after[0].slice(0, 2)).toEqual(before[0].slice(0, 2));
  expect(after[1].slice(0, 3)).toEqual(before[1].slice(0, 3));
  expect(after[2]).toEqual(before[2]);
});
