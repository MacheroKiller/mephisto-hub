import { Locator } from '@playwright/test';
import { places } from './support/layout';
import { expect, test } from './support/test';

test('the navigation goes to the sprints and marks it', async ({
  page,
  api,
}) => {
  api.addSprint();
  await page.goto('/');
  await page.getByRole('link', { name: 'Sprints' }).click();
  await expect(page).toHaveURL('/sprints');
  await expect(page.getByRole('link', { name: 'Sprints' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('link', { name: 'Sprint 14' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sprint 15' })).toBeVisible();
});

test('a new project goes from its first sprint to its board', async ({
  page,
  api,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Project: Checkout' }).click();
  await page.getByRole('menuitem', { name: 'New project' }).click();
  const name = page.getByRole('textbox', { name: 'Name' });
  await expect(name).toBeFocused();
  await name.fill('Mobile app');
  await page.getByRole('button', { name: 'Create project' }).click();

  await expect(
    page.getByRole('button', { name: 'Project: Mobile app' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Create a sprint' }).click();
  await name.fill('Sprint 1');
  await page.getByLabel('Goal').fill('Log in with a fingerprint');
  await page.getByRole('button', { name: 'Create sprint' }).click();

  await expect(page.getByText('Sprint 1 is ready')).toBeVisible();
  await page.getByRole('button', { name: 'Start Sprint 1' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sprint 1');
  await expect(page.getByText('This sprint has no stories yet')).toBeVisible();
  expect(api.sprints.at(-1)).toMatchObject({ projectId: 2, status: 'ACTIVE' });
});

test('renaming a project changes its name everywhere', async ({
  page,
  api,
}) => {
  await page.goto('/sprints');
  await page.getByRole('button', { name: 'Project: Checkout' }).click();
  await page.getByRole('menuitem', { name: 'Rename project' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Payments');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(
    page.getByRole('button', { name: 'Project: Payments' }),
  ).toBeVisible();
  expect(api.projects[0].name).toBe('Payments');
});

test('finishing a sprint moves what is left and leaves a report', async ({
  page,
  api,
}) => {
  api.addSprint();
  api.add(['Retry failed webhooks'], 'DONE');
  api.add(['Refund by store credit'], 'IN_PROGRESS');
  api.propose(['Offer gift cards']);
  await page.goto('/sprints');
  await page.getByRole('button', { name: 'Finish Sprint 14' }).click();

  const dialog = page.getByRole('dialog', { name: 'Finish Sprint 14?' });
  await expect(dialog.getByText('1 story done stays in it')).toBeVisible();
  await expect(dialog.getByLabel('1 story not done goes to')).toHaveValue('15');
  await expect(dialog.getByText('Each one keeps its column')).toBeVisible();
  const finish = dialog.getByRole('button', { name: 'Finish sprint' });
  await finish.click();
  await expect(dialog.getByText('Choose what to do with them')).toBeVisible();
  await dialog.getByLabel(/Keep waiting/).check();
  await finish.click();
  await expect(dialog).toBeHidden();

  const planned = page.getByRole('region', { name: 'Planned' });
  await expect(planned.getByText('1 story · 1 proposal')).toBeVisible();
  await page.getByRole('link', { name: 'Sprint 14' }).click();
  await expect(page).toHaveURL('/sprints/14');
  await expect(page.getByText('1 of 2 done').first()).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Not done' }).getByRole('link'),
  ).toHaveText('Refund by store credit');

  await page.getByRole('link', { name: 'Retry failed webhooks' }).click();
  const story = page.getByRole('dialog');
  await expect(story.getByText('Sprint 14 · Finished')).toBeVisible();
  await expect(story.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/sprints/14');
});

test('what was started keeps its column in the next sprint', async ({
  page,
  api,
}) => {
  api.addSprint();
  api.add(['Validate the tax id'], 'TODO', 15);
  api.add(['Refund by store credit'], 'IN_PROGRESS');
  api.add(['Offer gift cards']);
  await page.goto('/sprints');
  await page.getByRole('button', { name: 'Finish Sprint 14' }).click();
  const dialog = page.getByRole('dialog', { name: 'Finish Sprint 14?' });
  await dialog.getByRole('button', { name: 'Finish sprint' }).click();
  await expect(dialog).toBeHidden();

  await page.goto('/sprints/15');
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows.nth(1)).toContainText('Refund by store credit');
  await expect(rows.nth(1)).toContainText('In progress');
  await expect(page.getByText('In progress')).toHaveCount(1);

  // Its order is one single list, whatever the column of each story.
  await page.getByRole('button', { name: 'Move story 2' }).click();
  await page.getByRole('menuitem', { name: 'Move up' }).click();
  await expect(rows.first()).toContainText('Refund by store credit');
  await expect.poll(() => api.stories[0].title).toBe('Refund by store credit');
  expect(api.stories[0]).toMatchObject({ sprintId: 15, status: 'IN_PROGRESS' });
});

test('in the backlog, what was started goes back to Todo', async ({
  page,
  api,
}) => {
  api.add(['Refund by store credit'], 'IN_PROGRESS');
  await page.goto('/sprints');
  await page.getByRole('button', { name: 'Finish Sprint 14' }).click();
  const dialog = page.getByRole('dialog', { name: 'Finish Sprint 14?' });
  await expect(dialog.getByText('they go back to Todo')).toBeVisible();
  await dialog.getByRole('button', { name: 'Finish sprint' }).click();
  await expect(dialog).toBeHidden();
  expect(api.stories[0]).toMatchObject({ sprintId: null, status: 'TODO' });
});

test('a planned sprint gets stories, and its place shows everywhere', async ({
  page,
  api,
}) => {
  api.addSprint();
  api.add(['Refund by store credit']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Move story 1' }).click();
  await page.getByRole('menuitem', { name: 'Move to Sprint 15' }).click();
  await expect(page.getByText('#1 is now in Sprint 15')).toBeVisible();

  await page.goto('/sprints/15');
  await expect(page.getByText('Finish Sprint 14 first')).toBeVisible();
  await page.getByRole('button', { name: 'New story' }).click();
  await expect(page.getByLabel('Place')).toHaveValue('15');
  await page.getByLabel('Title').fill('Offer gift cards');
  await page.getByRole('button', { name: 'Create story' }).click();
  await page.getByRole('link', { name: 'Offer gift cards' }).click();
  await expect(page).toHaveURL('/sprints/15/stories/2');
  await expect(
    page.getByRole('dialog').getByRole('combobox', { name: 'Place' }),
  ).toHaveValue('15');
  expect(api.stories.map((s) => s.sprintId)).toEqual([15, 15]);
});

test('deleting a planned sprint sends its stories to the backlog', async ({
  page,
  api,
}) => {
  const { id } = api.addSprint();
  api.add(['Refund by store credit'], 'TODO', id);
  await page.goto('/sprints/15');
  await page.getByRole('button', { name: 'More about Sprint 15' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL('/sprints');
  await expect(page.getByRole('link', { name: 'Sprint 15' })).toHaveCount(0);
  expect(api.backlogTitles()).toEqual(['Refund by store credit']);
});

test('what another person does with the sprints shows at once', async ({
  page,
  api,
}) => {
  api.addSprint();
  await page.goto('/sprints');
  await expect(page.getByRole('link', { name: 'Sprint 15' })).toBeVisible();
  api.editSprintAsSomeoneElse(15, { name: 'Refunds without help' });
  await expect(
    page.getByRole('link', { name: 'Refunds without help' }),
  ).toBeVisible();
});

test('nothing moves when the sprints arrive', async ({ page, api }) => {
  const release = api.holdLists();
  await page.goto('/sprints');
  const fixed = [
    page.getByRole('heading', { name: 'Sprints', level: 1 }),
    page.getByRole('button', { name: 'New sprint' }),
  ];
  await expect(page.locator('.sprints__skeleton').first()).toBeVisible();
  await expect(page.getByText('Checkout platform')).toBeVisible();
  const before = await places(...fixed);
  release();
  await expect(page.getByRole('link', { name: 'Sprint 14' })).toBeVisible();
  expect(await places(...fixed)).toEqual(before);
});

for (const path of ['/', '/sprints', '/sprints/13', '/sprints/15']) {
  test(`${path} fits the width of the screen`, async ({ page, api }) => {
    const long =
      'Refunds and partial refunds of every payment method we have today';
    api.addSprint({ id: 13, name: long, status: 'CLOSED', goal: long });
    api.addSprint({ id: 15, name: long, goal: long });
    api.add([long], 'DONE', 13);
    api.add([long], 'TODO', 15);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\w/);
    await expect(page.locator('.tf-skeleton')).toHaveCount(0);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
}

test('the lists are as wide as the header @desktop', async ({ page, api }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  api.addSprint({ id: 13, name: 'Sprint 13', status: 'CLOSED' });
  api.add(['Refund by store credit'], 'DONE', 13);

  // From the title on the left to the last button on the right.
  const wide = async (path: string, list: Locator) => {
    await page.goto(path);
    await expect(list.first()).toBeVisible();
    await expect(page.locator('.tf-skeleton')).toHaveCount(0);
    const [[x], [left, , width]] = await places(
      page.getByRole('heading', { level: 1 }),
      list,
    );
    expect(left).toBe(x);
    expect(left + width).toBe(1920 - x);
  };
  await wide('/sprints', page.locator('app-sprint-card'));
  await wide('/sprints', page.locator('.sprints__closed'));
  await wide('/sprints/13', page.locator('.sprint-report__stories'));
  await wide('/members', page.locator('.members__list'));
});
