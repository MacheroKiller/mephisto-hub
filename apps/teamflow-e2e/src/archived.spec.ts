import { places } from './support/layout';
import { expect, test } from './support/test';

test('an archived story comes back from the backlog', async ({ page, api }) => {
  api.addToBacklog('Export refunds', 'Offer gift cards');
  await page.goto('/backlog/stories/2');
  await page.getByRole('button', { name: 'Archive' }).click();
  await page
    .getByRole('dialog', { name: 'Archive story #2?' })
    .getByRole('button', { name: 'Archive' })
    .click();
  await expect(page).toHaveURL('/backlog');

  await page.getByRole('link', { name: 'Archived' }).click();
  await expect(page).toHaveURL('/backlog/archived');
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByText('Backlog'),
  ).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Restore story 2' }).click();
  await expect(page.getByText('#2 is back in the backlog')).toBeVisible();
  await expect(page.getByText('Nothing is archived')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Archived stories' }),
  ).toBeFocused();

  await page.getByRole('main').getByRole('link', { name: 'Backlog' }).click();
  await expect(
    page.getByRole('link', { name: 'Offer gift cards' }),
  ).toBeVisible();
});

test('nothing moves when the archived stories arrive', async ({
  page,
  api,
}) => {
  api.addArchived('Export refunds', 'Offer gift cards');
  const release = api.holdLists();
  await page.goto('/backlog/archived');
  const title = page.getByRole('heading', { name: 'Archived stories' });
  const skeletons = page.locator('.archived__skeleton');
  await expect(title).toBeVisible();
  const before = await places(title, skeletons, skeletons.nth(1));
  release();
  const rows = page.getByRole('listitem');
  await expect(rows).toHaveCount(2);
  expect(await places(title, rows, rows.nth(1))).toEqual(before);
});
