import { expect, test } from './support/test';

test('what somebody else changes appears without reloading', async ({
  page,
  api,
}) => {
  api.add(['Rotate the signing keys', 'Retry failed webhooks']);
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'Rotate the signing keys' }),
  ).toBeVisible();

  api.editAsSomeoneElse(1, { title: 'Rotate the keys every month' });
  await expect(
    page.getByRole('link', { name: 'Rotate the keys every month' }),
  ).toBeVisible();
  // And again, on the next connection.
  api.editAsSomeoneElse(2, { title: 'Retry webhooks for a day' });
  await expect(
    page.getByRole('link', { name: 'Retry webhooks for a day' }),
  ).toBeVisible();
});

test('a change waits while a card is in the hand @desktop', async ({
  page,
  api,
}) => {
  api.add(['Rotate the signing keys', 'Retry failed webhooks']);
  await page.goto('/');
  const card = page
    .getByRole('listitem')
    .filter({ hasText: 'Retry failed webhooks' });
  const from = await card.boundingBox();
  const to = await page
    .getByRole('list', { name: 'In progress' })
    .boundingBox();
  if (!from || !to) throw new Error('The card or the column is not visible');
  await page.mouse.move(from.x + 40, from.y + 50);
  await page.mouse.down();
  await page.mouse.move(to.x + 100, to.y + 100, { steps: 10 });
  await expect(page.locator('.cdk-drag-preview')).toBeVisible();

  const told = page.waitForResponse('**/events');
  api.editAsSomeoneElse(2, { status: 'DONE', title: 'Webhooks, done' });
  await told;
  // Long enough for a list that did not wait to come and replace the cards.
  await page.waitForTimeout(500);
  await expect(page.locator('.cdk-drag-preview')).toContainText(
    'Retry failed webhooks',
  );

  await page.mouse.up();
  await expect(
    page.getByRole('list', { name: 'In progress' }).getByRole('link'),
  ).toHaveText('Webhooks, done');
});

test('a change does not touch what is being written', async ({ page, api }) => {
  api.add(['Rotate the signing keys']);
  await page.goto('/stories/1');
  await page.getByRole('button', { name: 'Edit' }).click();
  const title = page.getByRole('textbox', { name: 'Title' });
  await title.fill('Rotate the keys every week');

  const told = page.waitForResponse('**/events');
  api.editAsSomeoneElse(1, { title: 'Rotate the keys every month' });
  await told;
  await expect(page.getByText('Rotate the keys every month')).toHaveCount(1);
  await expect(title).toHaveValue('Rotate the keys every week');

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Someone else changed this story')).toBeVisible();
  await expect(title).toHaveValue('Rotate the keys every week');
});

test('proposals come in one by one, apart from the stories', async ({
  page,
  api,
}) => {
  api.add(['Rotate the signing keys']);
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Rotate/ })).toBeVisible();

  api.propose(['Export invoices as CSV', 'Refund by email', 'Audit log']);
  await expect(page.getByText('Claude proposes 3 stories')).toHaveCount(2);
  const delays = await page
    .locator('.tf-arrived')
    .evaluateAll((cards) =>
      cards.map((c) => getComputedStyle(c).animationDelay),
    );
  expect(delays).toEqual(['0s', '0.12s', '0.24s']);
  const card = page.locator('app-proposal-card').first();
  await expect(card).toHaveCSS('border-style', 'dashed');
  await expect(card).toContainText('Claude');
  await expect(page.getByRole('button', { name: 'Move story 2' })).toHaveCount(
    0,
  );
});

test('with reduced motion the proposals are just there', async ({
  page,
  api,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText('Create the first one')).toBeVisible();
  api.propose(['Export invoices as CSV', 'Refund by email']);
  const card = page.locator('.tf-arrived').first();
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS('animation-name', 'none');
});

test('a proposal cannot be dragged @desktop', async ({ page, api }) => {
  api.propose(['Export invoices as CSV']);
  await page.goto('/');
  const box = await page.locator('app-proposal-card').boundingBox();
  if (!box) throw new Error('The proposal is not visible');
  await page.mouse.move(box.x + 60, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 500, box.y + 80, { steps: 8 });
  await expect(page.locator('.cdk-drag-preview')).toHaveCount(0);
  await page.mouse.up();
  expect(api.titles('TODO')).toEqual(['Export invoices as CSV']);
});

test('accepting all, editing and discarding', async ({ page, api }) => {
  api.propose(['Export invoices as CSV', 'Refund by email']);
  api.propose(['Audit log', 'Dark invoices']);
  await page.goto('/');

  await page.getByRole('button', { name: 'Accept all' }).first().click();
  await expect(page.locator('app-story-card')).toHaveCount(2);
  await expect(page.locator('app-proposal-card')).toHaveCount(2);

  await page.getByRole('button', { name: 'Discard story 4' }).click();
  const question = page.getByRole('dialog', { name: 'Discard proposal #4?' });
  await question.getByRole('button', { name: 'Discard' }).click();
  await expect(page.locator('app-proposal-card')).toHaveCount(1);

  await page.getByRole('link', { name: 'Edit story 3' }).click();
  const title = page.getByRole('textbox', { name: 'Title' });
  await title.fill('Audit log of refunds');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Accept', exact: true }).click();
  await expect(page.getByLabel('Place')).toBeVisible();
  await page.getByRole('button', { name: 'Close story' }).click();
  await expect(page.locator('app-proposal-card')).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Audit log of refunds' }),
  ).toBeVisible();
});

test('undoing a request takes its proposals away', async ({ page, api }) => {
  api.add(['Rotate the signing keys']);
  api.propose(['Export invoices as CSV', 'Refund by email']);
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Undo the request of Claude' })
    .click();
  await page.getByRole('button', { name: 'Undo request' }).click();
  await expect(
    page.getByText('The request of Claude was undone'),
  ).toBeVisible();
  await expect(page.locator('app-proposal-card')).toHaveCount(0);
  await expect(page.locator('app-story-card')).toHaveCount(1);
});

test('the backlog shows proposals too', async ({ page, api }) => {
  api.addToBacklog('Rotate the signing keys');
  api.propose(['Export invoices as CSV'], null);
  await page.goto('/backlog');
  await expect(page.locator('app-proposal-card')).toHaveCount(1);
  await expect(page.locator('.tf-screen-header__note')).toContainText(
    '1 story',
  );
});

test('long proposals fit the screen', async ({ page, api }) => {
  api.propose([
    'Reconcile the settlement files of every payment provider with the ledger'.repeat(
      2,
    ),
    'Supercalifragilisticexpialidocious'.repeat(5),
  ]);
  await page.goto('/');
  await expect(page.locator('app-proposal-card')).toHaveCount(2);
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
});
