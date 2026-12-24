import { Page } from '@playwright/test';
import { places } from './support/layout';
import { expect, test } from './support/test';

const LONG_LIST = Array.from({ length: 30 }, (_, i) => `Story number ${i + 1}`);

/** Drags a card with the mouse to the middle of a column. */
async function dragTo(page: Page, title: string, column: string) {
  const card = page.getByRole('listitem').filter({ hasText: title });
  const from = await card.boundingBox();
  const to = await page.getByRole('list', { name: column }).boundingBox();
  if (!from || !to) throw new Error('The card or the column is not visible');

  await page.mouse.move(from.x + 40, from.y + 50);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 60, { steps: 4 });
  await page.mouse.move(to.x + 100, to.y + 200, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator('.cdk-drag-preview')).toHaveCount(0);
}

test('the column titles stay visible down a long list @desktop', async ({
  page,
  api,
}) => {
  api.add(LONG_LIST);
  await page.goto('/');
  const last = page.getByRole('link', { name: 'Story number 30' });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  for (const name of ['Todo', 'In progress', 'Done']) {
    await expect(page.getByRole('heading', { name })).toBeInViewport({
      ratio: 1,
    });
  }
});

test('the tabs and the navigation stay visible down a long list @phone', async ({
  page,
  api,
}) => {
  api.add(LONG_LIST);
  await page.goto('/');
  const last = page.getByRole('link', { name: 'Story number 30' });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page.getByRole('heading', { level: 1 })).not.toBeInViewport();
  for (const name of [/Todo/, /In progress/, /Done/]) {
    await expect(page.getByRole('button', { name })).toBeInViewport({
      ratio: 1,
    });
  }
  await expect(page.getByRole('link', { name: 'Backlog' })).toBeInViewport({
    ratio: 1,
  });
});

test('dragging a card moves it without opening it @desktop', async ({
  page,
  api,
}) => {
  api.add(['Refund by store credit', 'Retry failed webhooks']);
  await page.goto('/');
  await dragTo(page, 'Refund by store credit', 'In progress');
  await expect
    .poll(() => api.titles('IN_PROGRESS'))
    .toEqual(['Refund by store credit']);
  await expect(page).toHaveURL('/');

  await page.getByText('Refund by store credit').click();
  await expect(page).toHaveURL('/stories/1');
});

test('the keyboard moves a card with Space and opens it with Enter @desktop', async ({
  page,
  api,
}) => {
  api.add(['Refund by store credit']);
  await page.goto('/');
  const card = page.getByRole('link', { name: 'Refund by store credit' });
  await card.focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Moving #1')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(card).toBeFocused();
  await page.keyboard.press('Enter');
  await expect
    .poll(() => api.titles('IN_PROGRESS'))
    .toEqual(['Refund by store credit']);
  await expect(page).toHaveURL('/');

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/stories/1');
});

test('a new story goes to the sprint, or to the backlog if chosen', async ({
  page,
  api,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New story' }).click();
  const place = page.getByLabel('Place');
  await expect(place).toHaveValue('board');
  await page.getByLabel('Title').fill('Offer store credit');
  await page.getByRole('button', { name: 'Create story' }).click();
  await expect(
    page.getByRole('link', { name: 'Offer store credit' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'New story' }).click();
  await page.getByLabel('Title').fill('Export refunds');
  await place.selectOption('backlog');
  await page.getByRole('button', { name: 'Create story' }).click();
  await expect(page.getByText('#2 was created in the backlog')).toBeVisible();
  expect(api.titles('TODO')).toEqual(['Offer store credit']);
  expect(api.backlogTitles()).toEqual(['Export refunds']);
});

test('a card goes to the backlog from its menu', async ({ page, api }) => {
  api.add(['Refund by store credit']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Move story 1' }).click();
  await page.getByRole('menuitem', { name: 'Move to Backlog' }).click();
  await expect(page.getByText('#1 is now in the backlog')).toBeVisible();
  expect(api.backlogTitles()).toEqual(['Refund by store credit']);
});

test('nothing moves when the board arrives', async ({ page, api }) => {
  api.add(['Refund by store credit']);
  api.stories[0].description = 'A first paragraph with enough text. '.repeat(6);
  const release = api.holdLists();
  await page.goto('/');
  const fixed = [
    page.getByRole('button', { name: 'New story' }),
    page.getByRole('list', { name: 'Todo' }),
  ];
  const skeletons = page.locator('.board-column__skeleton');
  await expect(skeletons.first()).toBeVisible();
  await expect(page.getByText('Checkout platform')).toBeVisible();
  const before = await places(...fixed, skeletons);
  release();
  const card = page
    .getByRole('listitem')
    .filter({ hasText: 'Refund by store credit' });
  await expect(card).toBeVisible();
  expect(await places(...fixed, card)).toEqual(before);
});

test('a card shows only the first paragraph, in two lines at most', async ({
  page,
  api,
}) => {
  api.add(['Short', 'Long']);
  api.stories[0].description = 'Why it matters.\n\nDone when:\n- It works';
  api.stories[1].description = 'A first paragraph with enough text. '.repeat(9);
  await page.goto('/');
  await expect(page.getByText('Why it matters.')).toHaveText('Why it matters.');
  await expect(page.getByText('Done when')).toHaveCount(0);
  const long = page.getByText('A first paragraph');
  const { height, line } = await long.evaluate((element) => ({
    height: element.clientHeight,
    line: parseFloat(getComputedStyle(element).lineHeight),
  }));
  expect(Math.round(height / line)).toBe(2);
});
