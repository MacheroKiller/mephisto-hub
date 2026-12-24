import { Page } from '@playwright/test';
import { expect, test } from './support/test';

const TITLE = 'Refund by store credit';

const heading = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('heading', { name, level: 2 });

test.beforeEach(({ api }) => api.add([TITLE, 'Retry failed webhooks']));

test('a link opens the story, and Escape goes back to its card', async ({
  page,
}) => {
  await page.goto('/stories/1');
  await expect(heading(page, TITLE)).toBeVisible();
  const card = page.locator('#story-1');
  await expect(card).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/');
  await expect(card).toBeFocused();
});

test('closing before the board has loaded leaves the focus on its title', async ({
  page,
  api,
}) => {
  const release = api.holdLists();
  await page.goto('/stories/1');
  await expect(heading(page, TITLE)).toBeVisible();
  await page.keyboard.press('Escape');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toBeFocused();
  release();
  await expect(title).toHaveText('Sprint 14');
  await expect(title).toBeFocused();
});

test('the back button of the browser closes the story', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: TITLE }).click();
  await expect(heading(page, TITLE)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('an edit shows on the card behind', async ({ page, api }) => {
  await page.goto('/stories/1');
  await page.getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByLabel('Title')).toBeFocused();
  await page.getByLabel('Title').fill('Refund to the store balance');
  await page.getByLabel('Assignee').selectOption('Tomás Okafor');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(heading(page, 'Refund to the store balance')).toBeVisible();
  expect(api.stories[0]).toMatchObject({ assigneeId: 2, version: 1 });

  await page.getByRole('button', { name: 'Close story' }).click();
  await expect(
    page.getByRole('link', { name: 'Refund to the store balance' }),
  ).toBeVisible();
});

test.describe('when two people edit the same story', () => {
  test.beforeEach(async ({ page, api }) => {
    // Short, so the form is scrolled when the warning appears above it.
    await page.setViewportSize({ width: 360, height: 480 });
    await page.goto('/stories/1');
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByLabel('Description').fill('What I wrote');
    await page.getByLabel('Assignee').focus();
    api.editAsSomeoneElse(1, { description: 'What the other person wrote' });
    await page.getByRole('button', { name: 'Save' }).click();
  });

  test('the second gets a warning and keeps the text', async ({
    page,
    api,
  }) => {
    const warning = page.getByRole('alert');
    await expect(warning).toContainText('Someone else changed this story');
    await expect(warning).toContainText('What the other person wrote');
    await expect(warning).toBeInViewport();
    await expect(page.getByLabel('Description')).toHaveValue('What I wrote');
    expect(api.stories[0].description).toBe('What the other person wrote');
  });

  test('the second can still save', async ({ page, api }) => {
    await page.getByRole('button', { name: 'Save mine' }).click();
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
    expect(api.stories[0].description).toBe('What I wrote');
  });
});

test('saving mine keeps what the other person changed and I did not', async ({
  page,
  api,
}) => {
  await page.goto('/stories/1');
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Title').fill('My title');
  api.editAsSomeoneElse(1, { title: 'Their title', assigneeId: 2 });
  await page.getByRole('button', { name: 'Save' }).click();

  const warning = page.getByRole('alert');
  await expect(warning).toContainText('Title · yours replaces it');
  await expect(warning).toContainText('Assignee · stays');
  await expect(page.getByLabel('Title')).toHaveValue('My title');
  await expect(page.getByLabel('Assignee')).toHaveValue('2');

  await page.getByRole('button', { name: 'Save mine' }).click();
  await expect(heading(page, 'My title')).toBeVisible();
  expect(api.stories[0]).toMatchObject({ title: 'My title', assigneeId: 2 });
});

test('closing with unsaved changes asks first', async ({ page }) => {
  await page.goto('/stories/1');
  await page.getByRole('button', { name: 'Edit' }).click();
  const title = page.getByLabel('Title');
  await title.fill('Half a thought');

  // Twice: browsers stop letting a page keep a dialog open after the first.
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('Escape');
    await expect(page.getByText('Discard your changes?')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Discard your changes?')).toBeHidden();
    await expect(title).toHaveValue('Half a thought');
  }

  await page.getByRole('button', { name: 'Close story' }).click();
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL('/');
});

test('the story moves to another column and to the backlog', async ({
  page,
  api,
}) => {
  await page.goto('/stories/1');
  const place = page.getByLabel('Place');
  await place.selectOption('In progress');
  await expect.poll(() => api.titles('IN_PROGRESS')).toEqual([TITLE]);
  await expect(place).toBeEnabled();
  await place.selectOption('Backlog');
  await expect.poll(() => api.backlogTitles()).toEqual([TITLE]);
});

test('archiving asks first and removes the card', async ({ page, api }) => {
  await page.goto('/stories/1');
  await page.getByRole('button', { name: 'Archive' }).click();
  const question = page.getByRole('dialog', { name: 'Archive story #1?' });
  await question.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByText('#1 was archived')).toBeVisible();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: TITLE })).toBeHidden();
  expect(api.stories).toHaveLength(1);
});

test('a story that does not exist says so', async ({ page }) => {
  await page.goto('/stories/99');
  await expect(page.getByRole('alert')).toContainText('Story not found');
});
