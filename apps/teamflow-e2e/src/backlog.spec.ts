import { places } from './support/layout';
import { expect, test } from './support/test';

test.beforeEach(({ api }) => {
  api.addToBacklog('Export refunds', 'Offer gift cards', 'Archive old orders');
});

test('the navigation goes to the backlog and marks it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Backlog' }).click();
  await expect(page).toHaveURL('/backlog');
  await expect(
    page.getByRole('heading', { name: 'Backlog', level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Backlog' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('a new story stays in the backlog', async ({ page, api }) => {
  await page.goto('/backlog');
  await page.getByRole('button', { name: 'New story' }).click();
  await expect(page.getByLabel('Place')).toHaveValue('');
  await page.getByLabel('Title').fill('Show taxes by country');
  await page.getByRole('button', { name: 'Create story' }).click();
  await expect(
    page.getByRole('link', { name: 'Show taxes by country' }),
  ).toBeVisible();
  expect(api.backlogTitles()).toContain('Show taxes by country');
});

test('a story joins the sprint @desktop', async ({ page, api }) => {
  await page.goto('/backlog');
  await page.getByRole('button', { name: 'Add story 2 to Sprint 14' }).click();
  await expect(page.getByText('#2 is now in Sprint 14')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Offer gift cards' }),
  ).toBeHidden();
  await expect(
    page.getByRole('link', { name: 'Archive old orders' }),
  ).toBeFocused();
  expect(api.titles('TODO')).toEqual(['Offer gift cards']);
});

test('the menu of a row adds it to the sprint and reorders @phone', async ({
  page,
  api,
}) => {
  await page.goto('/backlog');
  await page.getByRole('button', { name: 'Move story 3' }).tap();
  await page.getByRole('menuitem', { name: 'Move up' }).tap();
  await expect
    .poll(() => api.backlogTitles())
    .toEqual(['Export refunds', 'Archive old orders', 'Offer gift cards']);

  await page.getByRole('button', { name: 'Move story 1' }).tap();
  await page.getByRole('menuitem', { name: 'Move to Sprint 14' }).tap();
  await expect(page.getByText('#1 is now in Sprint 14')).toBeVisible();
  expect(api.titles('TODO')).toEqual(['Export refunds']);
});

test('a story opens over the backlog and closes back to it', async ({
  page,
}) => {
  await page.goto('/backlog');
  await page.getByRole('link', { name: 'Offer gift cards' }).click();
  await expect(page).toHaveURL('/backlog/stories/2');
  await page.getByRole('button', { name: 'Close story' }).click();
  await expect(page).toHaveURL('/backlog');
});

test('the title is there from the start and nothing moves when the rows arrive', async ({
  page,
  api,
}) => {
  const release = api.holdLists();
  await page.goto('/backlog');
  const title = page.getByRole('heading', { name: 'Backlog', level: 1 });
  const fixed = [title, page.getByRole('button', { name: 'New story' })];
  const skeletons = page.locator('.story-rows__skeleton');
  await expect(title).toBeVisible();
  const before = await places(...fixed, skeletons, skeletons.nth(1));
  release();
  const rows = page.getByRole('listitem');
  await expect(rows).toHaveCount(3);
  expect(await places(...fixed, rows, rows.nth(1))).toEqual(before);
});

test('on phones a row is only as tall as its title @phone', async ({
  page,
  api,
}) => {
  api.stories[1].title =
    'A title that needs two lines on a phone, or even more';
  await page.goto('/backlog');
  const rows = page.getByRole('listitem');
  await expect(rows).toHaveCount(3);
  const [[, , , short], [, , , long]] = await places(rows, rows.nth(1));
  expect(short).toBeLessThan(90);
  expect(long).toBeGreaterThan(short);
});
