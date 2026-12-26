import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { SprintSummary } from '../../core/models/sprint.model';
import { LiveService } from '../../core/services/live/live.service';
import { TestLive } from '../../core/utils/testing-live.util';
import { testPage } from '../../core/utils/testing-page.util';
import { testSummary } from '../../core/utils/testing-sprint.util';
import { testToken } from '../../core/utils/testing-token.util';
import { SprintsScreen } from './sprints.screen';

const PROJECT = { id: 7, workspaceId: 1, name: 'Payments' };
const LIST = '/api/v1/projects/7/sprints?size=100';

const ACTIVE = testSummary({
  id: 14,
  name: 'Sprint 14',
  totals: { total: 5, todo: 2, inProgress: 1, done: 2 },
});
const LATER = testSummary({ id: 15, name: 'Sprint 15', status: 'PLANNED' });
const SOONER = testSummary({
  id: 16,
  name: 'Sprint 16',
  status: 'PLANNED',
  startsOn: '2027-01-04',
});
const CLOSED = testSummary({
  id: 13,
  name: 'Sprint 13',
  status: 'CLOSED',
  finishedAt: '2026-12-12T12:00:00Z',
  totals: { total: 6, todo: 1, inProgress: 0, done: 5 },
});

function setUp() {
  localStorage.clear();
  localStorage.setItem('teamflow-auth-token', testToken(60));
  const live = new TestLive();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideIcons(TEAMFLOW_ICONS),
      { provide: LiveService, useValue: live },
    ],
  });
  const fixture = TestBed.createComponent(SprintsScreen);
  document.body.append(fixture.nativeElement);
  const page = fixture.nativeElement as HTMLElement;
  const backend = TestBed.inject(HttpTestingController);

  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise((done) => setTimeout(done));
  };
  const answer = async (url: string, body: object | null, status = 200) => {
    const request = await vi.waitFor(() => backend.expectOne(url));
    request.flush(body, { status, statusText: 'x' });
    await settle();
    return request.request;
  };
  const find = <T extends HTMLElement>(selector: string) =>
    vi.waitFor(() => {
      const element = document.querySelector<T>(selector);
      if (!element) throw new Error(`There is no ${selector}`);
      return element;
    });

  return {
    page,
    live,
    answer,
    settle,
    find,
    async open(...sprints: SprintSummary[]) {
      await answer('/api/v1/projects?size=100', testPage([PROJECT]));
      await answer(LIST, testPage(sprints));
    },
    names: () =>
      [...page.querySelectorAll('.sprint-card__link, .sprints__link')].map(
        (link) => link.textContent?.trim(),
      ),
    async click(selector: string) {
      (await find(selector)).click();
      await settle();
    },
    async choose(item: string) {
      [...document.querySelectorAll<HTMLElement>('[role=menuitem]')]
        .find((option) => option.textContent?.trim() === item)
        ?.click();
      await settle();
    },
    async confirm() {
      (await find<HTMLDialogElement>('.confirm[open]')).close('confirm');
      await settle();
    },
    async write(selector: string, value: string) {
      const control = await find<HTMLInputElement>(selector);
      control.value = value;
      control.dispatchEvent(new Event('input'));
      control.dispatchEvent(new Event('change'));
      control.dispatchEvent(new Event('blur'));
      await settle();
    },
    async submit() {
      const form = await find('dialog[open].tf-dialog form');
      form.dispatchEvent(new Event('submit'));
      await settle();
    },
  };
}

describe('SprintsScreen', () => {
  // jsdom has no modal dialogs.
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (value?: string) {
      this.open = false;
      if (value !== undefined) this.returnValue = value;
      this.dispatchEvent(new Event('close'));
    };
  });
  afterEach(() => document.body.replaceChildren());

  it('shows the active one, the planned by date and the finished', async () => {
    const { page, open, names } = setUp();
    await open(SOONER, LATER, ACTIVE, CLOSED);
    expect(names()).toEqual([
      'Sprint 14',
      'Sprint 16',
      'Sprint 15',
      'Sprint 13',
    ]);
    expect(page.textContent).toContain('2 of 5 done · 1 in progress');
    expect(page.textContent).toContain('5 of 6 done');
    // Only one can be active.
    expect(page.querySelector('[aria-label="Start Sprint 16"]')).toBeNull();
    expect(page.textContent).toContain('Finish Sprint 14 to start the next');
  });

  it('invites to create the first one, with what is empty as null', async () => {
    const { page, open, click, write, submit, answer } = setUp();
    await open();
    expect(page.textContent).toContain('Create the first sprint');
    await click('.sprints__first button');
    await write('dialog[open] input:not([type])', '  Sprint 1  ');
    await submit();
    const request = await answer('/api/v1/projects/7/sprints', LATER, 201);
    expect(request.body).toEqual({
      name: 'Sprint 1',
      goal: null,
      startsOn: null,
      endsOn: null,
    });
    await answer(LIST, testPage([LATER]));
    expect(page.textContent).toContain('Sprint 15');
  });

  it('does not let a sprint end before it starts', async () => {
    const { page, open, click, write, submit } = setUp();
    await open();
    await click('.sprints__first button');
    await write('dialog[open] input:not([type])', 'Sprint 1');
    await write('dialog[open] input[id$=starts]', '2027-01-10');
    await write('dialog[open] input[id$=ends]', '2027-01-04');
    await submit();
    expect(page.textContent).toContain('It cannot end before it starts');
  });

  it('starts a planned one after asking', async () => {
    const { open, click, confirm, answer, names } = setUp();
    await open(LATER);
    await click('[aria-label="Start Sprint 15"]');
    await confirm();
    await answer('/api/v1/sprints/15/start', LATER);
    await answer(LIST, testPage([{ ...LATER, status: 'ACTIVE' }]));
    expect(names()).toEqual(['Sprint 15']);
  });

  it('says it when somebody started another one first', async () => {
    const { page, open, click, confirm, answer } = setUp();
    await open(LATER);
    await click('[aria-label="Start Sprint 15"]');
    await confirm();
    await answer('/api/v1/sprints/15/start', null, 409);
    await answer(LIST, testPage([LATER, ACTIVE]));
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'somebody has just changed the sprints',
    );
  });

  it('deletes only a planned one', async () => {
    const { page, open, click, choose, confirm, answer, names } = setUp();
    await open(LATER, ACTIVE);
    await click('[aria-label="More about Sprint 14"]');
    expect(document.querySelector('.tf-menu')?.textContent).not.toContain(
      'Delete',
    );
    page.click();
    await click('[aria-label="More about Sprint 15"]');
    await choose('Delete');
    await confirm();
    const request = await answer('/api/v1/sprints/15', null, 204);
    expect(request.method).toBe('DELETE');
    await answer(LIST, testPage([ACTIVE]));
    expect(names()).toEqual(['Sprint 14']);
  });

  describe('finishing a sprint', () => {
    async function openFinish(...sprints: SprintSummary[]) {
      const screen = setUp();
      await screen.open(...sprints);
      await screen.click('[aria-label="Finish Sprint 14"]');
      await screen.answer(LIST, testPage(sprints));
      const dialog = await screen.find('app-finish-sprint-modal dialog');
      return { ...screen, dialog };
    }

    it('sends what is left to the next one, unless another is chosen', async () => {
      const { dialog, submit, answer } = await openFinish(
        LATER,
        SOONER,
        ACTIVE,
      );
      const text = dialog.textContent?.replace(/\s+/g, ' ');
      expect(text).toContain('2 stories done stay in it.');
      expect(text).toContain('3 stories not done go to');
      const options = [...dialog.querySelectorAll('option')];
      expect(options.map((o) => o.textContent?.trim())).toEqual([
        'Sprint 16',
        'Sprint 15',
        'Backlog',
      ]);
      await submit();
      const request = await answer('/api/v1/sprints/14/finish', ACTIVE);
      expect(request.body).toEqual({ moveTo: 16, proposals: null });
    });

    it('asks what to do with the proposals', async () => {
      const { dialog, submit, find, settle, answer } = await openFinish({
        ...ACTIVE,
        proposals: 2,
      });
      expect(dialog.textContent?.replace(/\s+/g, ' ')).toContain(
        '2 proposals are still waiting for a decision',
      );
      await submit();
      expect(dialog.textContent).toContain('Choose what to do with them');
      const discard = await find<HTMLInputElement>('input[value=DISCARD]');
      discard.click();
      await settle();
      await submit();
      const request = await answer('/api/v1/sprints/14/finish', ACTIVE);
      expect(request.body).toEqual({ moveTo: null, proposals: 'DISCARD' });
    });

    it('reads the sprint again when it changed in the meantime', async () => {
      const { dialog, submit, answer } = await openFinish(ACTIVE);
      await submit();
      await answer('/api/v1/sprints/14/finish', null, 409);
      await answer(LIST, testPage([{ ...ACTIVE, proposals: 1 }]));
      expect(dialog.textContent).toContain('The sprint has just changed');
      expect(dialog.textContent?.replace(/\s+/g, ' ')).toContain(
        'A proposal is still waiting',
      );
    });
  });

  it('shows what others change, also in the projects', async () => {
    const { page, live, open, answer, names } = setUp();
    await open(LATER);
    // The first notice only says that it is connected.
    live.change(41, null);
    await answer(LIST, testPage([LATER]));
    live.change(0, null);
    await answer(LIST, testPage([LATER, ACTIVE]));
    await answer(
      '/api/v1/projects?size=100',
      testPage([{ ...PROJECT, name: 'Payments and refunds' }]),
    );
    expect(names()).toEqual(['Sprint 14', 'Sprint 15']);
    expect(page.querySelector('.project-menu__name')?.textContent).toBe(
      'Payments and refunds',
    );
  });

  it('tells who changed the project when its history opens', async () => {
    const { page, open, answer } = setUp();
    await open(LATER);
    const details = page.querySelector('details') as HTMLDetailsElement;
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    await answer(
      '/api/v1/projects/7/history?size=100',
      testPage([
        {
          id: 50,
          type: 'SPRINT_EDITED',
          subject: 'Sprint 15',
          createdAt: '2026-12-20T10:00:00Z',
          author: {
            user: { id: 5, username: 'maya', displayName: 'Maya Chen' },
            program: null,
            kind: null,
          },
          fields: [{ field: 'endsOn', from: null, to: '2027-01-17' }],
          batchId: null,
          canUndo: false,
        },
      ]),
    );
    const text = page.querySelector('app-change-list')?.textContent;
    expect(text?.replace(/\s+/g, ' ')).toContain('edited Sprint 15');
    expect(text).toContain('Ends: No date → Jan 17');
  });

  describe('projects', () => {
    it('creates one in the same workspace and opens it', async () => {
      const { page, open, click, choose, write, submit, answer } = setUp();
      await open(ACTIVE);
      await click('#project-menu');
      await choose('New project');
      await answer(
        '/api/v1/workspaces?size=100',
        testPage([{ id: 1, name: 'Shop' }]),
      );
      await write('#project-name', 'Mobile app');
      await submit();
      const created = { id: 9, workspaceId: 1, name: 'Mobile app' };
      const request = await answer('/api/v1/projects', created, 201);
      expect(request.body).toEqual({ workspaceId: 1, name: 'Mobile app' });
      expect(page.querySelector('.project-menu__name')?.textContent).toBe(
        'Mobile app',
      );
      expect(localStorage.getItem('teamflow-project')).toBe('9');
    });

    it('renames the current one', async () => {
      const { page, open, click, choose, find, write, submit, answer } =
        setUp();
      await open(ACTIVE);
      await click('#project-menu');
      await choose('Rename project');
      const name = await find<HTMLInputElement>('#project-name');
      expect(name.value).toBe('Payments');
      await write('#project-name', 'Refunds');
      await submit();
      const request = await answer('/api/v1/projects/7', {
        ...PROJECT,
        name: 'Refunds',
      });
      expect(request.method).toBe('PUT');
      expect(page.querySelector('.project-menu__name')?.textContent).toBe(
        'Refunds',
      );
    });

    it('offers to create one when there are none', async () => {
      const { page, answer } = setUp();
      await answer('/api/v1/projects?size=100', testPage([]));
      expect(page.textContent).toContain('You have no projects yet');
      expect(page.textContent).toContain('Create a project');
    });
  });
});
