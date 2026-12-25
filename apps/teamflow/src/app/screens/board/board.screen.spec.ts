import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { provideRouter } from '@angular/router';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { ProjectStories } from '../../core/models/project-stories.model';
import { LiveService } from '../../core/services/live/live.service';
import { TestLive } from '../../core/utils/testing-live.util';
import { testPage } from '../../core/utils/testing-page.util';
import { testSprint } from '../../core/utils/testing-sprint.util';
import { testStory } from '../../core/utils/testing-story.util';
import { testToken } from '../../core/utils/testing-token.util';
import { BoardScreen } from './board.screen';

const PROJECT = { id: 7, workspaceId: 1, name: 'Payments' };

const BOARD: ProjectStories = {
  project: PROJECT,
  sprint: testSprint(),
  openSprints: [testSprint()],
  stories: [
    testStory({ id: 11, ref: 1, title: 'Rotate keys', assigneeId: 5 }),
    testStory({ id: 12, ref: 2, title: 'Retry webhooks' }),
    testStory({ id: 13, ref: 3, title: 'Audit log', status: 'DONE' }),
  ],
  members: [{ id: 5, username: 'maya', displayName: 'Maya Chen' }],
  lastChange: 40,
};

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
  const fixture = TestBed.createComponent(BoardScreen);
  document.body.append(fixture.nativeElement);
  const page = fixture.nativeElement as HTMLElement;
  const backend = TestBed.inject(HttpTestingController);

  // Not `whenStable`: it waits for every request, also the ones a test leaves open.
  const settle = async () => {
    for (let i = 0; i < 3; i++) await new Promise((done) => setTimeout(done));
  };

  const answer = async (url: string, body: object | null, status = 200) => {
    const request = await vi.waitFor(() => backend.expectOne(url));
    request.flush(body, { status, statusText: 'x' });
    await settle();
    return request.request;
  };

  return {
    page,
    live,
    backend,
    answer,
    settle,
    async open(board: Partial<ProjectStories> = {}) {
      await answer('/api/v1/projects?size=100', testPage([PROJECT]));
      await answer('/api/v1/projects/7/board', { ...BOARD, ...board });
    },
    /** The numbers of the stories in each column. */
    columns: () =>
      [...page.querySelectorAll('.board-column__list')].map((list) =>
        [...list.querySelectorAll('.story-card__ref')].map((ref) =>
          ref.textContent?.trim(),
        ),
      ),
    async press(key: string) {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await settle();
    },
    async choose(ref: number, item: string) {
      page
        .querySelector<HTMLElement>(`[aria-label="Move story ${ref}"]`)
        ?.click();
      await settle();
      [...document.querySelectorAll<HTMLElement>('[cdkMenuItem]')]
        .find((option) => option.textContent?.trim() === item)
        ?.click();
      await settle();
    },
  };
}

describe('BoardScreen', () => {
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

  it('shows the stories of the project in their column and order', async () => {
    const { page, open, columns } = setUp();
    expect(page.textContent).not.toContain('nothing here');
    await open();
    expect(columns()).toEqual([['#1', '#2'], [], ['#3']]);
    expect(page.textContent).toContain('Sprint 1');
    expect(page.querySelector('[aria-label="Maya Chen"]')).not.toBeNull();
  });

  it('shows the dates of the sprint only when it has them', async () => {
    const { page, open } = setUp();
    const sprint = testSprint({ startsOn: '2026-03-14', endsOn: '2026-03-28' });
    await open({ sprint });
    expect(
      page.querySelector('.tf-screen-header__note')?.textContent?.trim(),
    ).toBe('Mar 14 – Mar 28');
  });

  it('shows an error instead of an empty board, and retries', async () => {
    const { page, answer } = setUp();
    await answer('/api/v1/projects?size=100', testPage([PROJECT]));
    await answer('/api/v1/projects/7/board', null, 500);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Could not load the board',
    );
    expect(page.querySelector('.board__columns')).toBeNull();

    page.querySelector<HTMLElement>('[role=alert] button')?.click();
    await answer('/api/v1/projects/7/board', BOARD);
    expect(page.textContent).toContain('Rotate keys');
  });

  it('changes project, and opens the same one next time', async () => {
    const other = { ...PROJECT, id: 8, name: 'Mobile app' };
    const { page, answer, settle } = setUp();
    await answer('/api/v1/projects?size=100', testPage([PROJECT, other]));
    await answer('/api/v1/projects/7/board', BOARD);

    page.querySelector<HTMLElement>('#project-menu')?.click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('[role=menuitemradio]')]
      .find((option) => option.textContent?.trim() === 'Mobile app')
      ?.click();
    await answer('/api/v1/projects/8/board', { ...BOARD, project: other });
    expect(page.querySelector('.project-menu__name')?.textContent).toBe(
      'Mobile app',
    );
    expect(localStorage.getItem('teamflow-project')).toBe('8');
  });

  it('retries the projects when they are what failed', async () => {
    const { page, answer, open } = setUp();
    await answer('/api/v1/projects?size=100', null, 500);
    page.querySelector<HTMLElement>('[role=alert] button')?.click();
    await open();
    expect(page.textContent).toContain('Rotate keys');
  });

  it('explains that there are no projects, sprint or stories', async () => {
    const { page, answer } = setUp();
    await answer('/api/v1/projects?size=100', testPage([]));
    expect(page.textContent).toContain('You have no projects yet');
    TestBed.resetTestingModule();

    const noSprint = setUp();
    await noSprint.open({ sprint: null, openSprints: [], stories: [] });
    expect(noSprint.page.textContent).toContain('No active sprint');
    expect(noSprint.page.querySelector('app-no-sprint')?.textContent).toContain(
      'Create a sprint',
    );
    noSprint.page
      .querySelector<HTMLElement>('.tf-screen-header__action')
      ?.click();
    const place = await vi.waitFor(() => {
      const select =
        noSprint.page.querySelector<HTMLSelectElement>('#new-story-place');
      if (!select) throw new Error('The form is still loading');
      return select;
    });
    expect([...place.options].map((option) => option.value)).toEqual(['']);
    TestBed.resetTestingModule();

    const noStories = setUp();
    await noStories.open({ stories: [] });
    expect(noStories.page.textContent).toContain('Create the first one');
  });

  it('starts the planned sprint when none is active', async () => {
    const { page, open, answer, settle } = setUp();
    const next = testSprint({ id: 4, name: 'Sprint 2', status: 'PLANNED' });
    await open({ sprint: null, openSprints: [next], stories: [] });
    expect(page.textContent).toContain('Sprint 2 is ready');
    page.querySelector<HTMLElement>('[aria-label="Start Sprint 2"]')?.click();
    await settle();
    page.querySelector<HTMLDialogElement>('.confirm[open]')?.close('confirm');
    await settle();
    await answer('/api/v1/sprints/4/start', next);
    const active = testSprint({ id: 4, name: 'Sprint 2' });
    await answer('/api/v1/projects/7/board', { ...BOARD, sprint: active });
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Sprint 2');
  });

  it('moves a story from its menu', async () => {
    const { open, choose, columns, answer } = setUp();
    await open();
    await choose(1, 'Move to Done');
    expect(columns()).toEqual([['#2'], [], ['#3', '#1']]);

    const request = await answer('/api/v1/stories/11/position', {});
    expect(request.body).toEqual({ status: 'DONE', afterId: 13 });
    expect(document.activeElement?.id).toBe('story-11');
  });

  it('sends a story to the backlog, and says where it went', async () => {
    const { page, open, choose, columns, answer } = setUp();
    await open();
    await choose(1, 'Move to Backlog');
    expect(columns()).toEqual([['#2'], [], ['#3']]);
    expect(document.activeElement?.id).toBe('story-12');

    const request = await answer('/api/v1/stories/11/place', {});
    expect(request.body).toEqual({ sprintId: null, status: 'TODO' });
    expect(page.querySelector('app-toast')?.textContent).toContain(
      '#1 is now in the backlog',
    );
  });

  it('reorders a story from its menu', async () => {
    const { open, choose, columns, answer } = setUp();
    await open();
    await choose(2, 'Move up');
    expect(columns()[0]).toEqual(['#2', '#1']);
    const request = await answer('/api/v1/stories/12/position', {});
    expect(request.body).toEqual({ status: 'TODO', afterId: null });
  });

  it('moves a story with the keyboard, and saves it once, when dropped', async () => {
    const { page, open, press, columns, backend, answer } = setUp();
    await open();
    page.querySelector<HTMLElement>('#story-12')?.focus();
    await press(' ');
    await press('ArrowUp');
    await press('ArrowRight');
    await press('ArrowRight');
    await press('ArrowDown');
    expect(columns()).toEqual([['#1'], [], ['#3', '#2']]);
    backend.expectNone('/api/v1/stories/12/position');

    await press('Enter');
    const request = await answer('/api/v1/stories/12/position', {});
    expect(request.body).toEqual({ status: 'DONE', afterId: 13 });
    expect(page.querySelector('#board-hint + [role=status]')?.textContent).toBe(
      'Story 2 dropped in Done, position 2 of 2',
    );
  });

  it.each([
    ['Escape', (h: ReturnType<typeof setUp>) => h.press('Escape')],
    [
      'leaving the card',
      (h: ReturnType<typeof setUp>) => {
        (document.activeElement as HTMLElement).blur();
        return h.settle();
      },
    ],
  ])('puts the story back with %s', async (_, giveUp) => {
    const board = setUp();
    await board.open();
    board.page.querySelector<HTMLElement>('#story-11')?.focus();
    await board.press(' ');
    await board.press('ArrowRight');
    expect(board.columns()).toEqual([['#2'], ['#1'], ['#3']]);

    await giveUp(board);
    expect(board.columns()).toEqual([['#1', '#2'], [], ['#3']]);
    board.backend.expectNone('/api/v1/stories/11/position');
    expect(board.page.querySelector('.board-column__item--grabbed')).toBeNull();
  });

  it('goes back to what the server has when a move fails', async () => {
    const { page, open, choose, columns, answer } = setUp();
    await open();
    await choose(1, 'Move to In progress');
    await answer('/api/v1/stories/11/position', null, 500);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Could not move #1',
    );
    await answer('/api/v1/projects/7/board', BOARD);
    expect(columns()).toEqual([['#1', '#2'], [], ['#3']]);
  });

  it('sends the moves one by one, in order', async () => {
    const { open, choose, backend, answer } = setUp();
    await open();
    await choose(1, 'Move to In progress');
    await choose(2, 'Move to In progress');
    backend.expectNone('/api/v1/stories/12/position');
    await answer('/api/v1/stories/11/position', {});
    const second = await answer('/api/v1/stories/12/position', {});
    expect(second.body).toEqual({ status: 'IN_PROGRESS', afterId: 11 });
  });

  describe('live changes', () => {
    const LATER: ProjectStories = {
      ...BOARD,
      lastChange: 41,
      stories: [
        { ...BOARD.stories[1], status: 'DONE' },
        BOARD.stories[0],
        BOARD.stories[2],
        testStory({ id: 14, ref: 4, title: 'New one' }),
      ],
    };
    const arrived = (page: HTMLElement) =>
      [...page.querySelectorAll('.tf-arrived .story-card__ref')].map((ref) =>
        ref.textContent?.trim(),
      );

    it('shows what others change, and marks only what comes in', async () => {
      const { page, live, open, answer, columns } = setUp();
      await open();
      expect(live.projectId).toBe(7);
      live.change(41, 14);
      await answer('/api/v1/projects/7/board', LATER);
      expect(columns()).toEqual([['#1', '#4'], [], ['#2', '#3']]);
      expect(arrived(page)).toEqual(['#4', '#2']);
    });

    it('does not read again what it already has', async () => {
      const { live, open, settle, backend } = setUp();
      await open();
      live.change(40);
      await settle();
      backend.expectNone('/api/v1/projects/7/board');
    });

    it('waits while a story is in the hand', async () => {
      const { page, live, open, press, answer, columns, settle, backend } =
        setUp();
      await open();
      page.querySelector<HTMLElement>('#story-11')?.focus();
      await press(' ');
      await press('ArrowRight');
      live.change(41, 14);
      await settle();
      backend.expectNone('/api/v1/projects/7/board');
      expect(columns()).toEqual([['#2'], ['#1'], ['#3']]);

      await press('Escape');
      await answer('/api/v1/projects/7/board', LATER);
      expect(columns()).toEqual([['#1', '#4'], [], ['#2', '#3']]);
      expect(document.activeElement?.id).toBe('story-11');
    });

    it('leaves out a list that was read before a move of the user', async () => {
      const { live, open, choose, answer, columns, settle } = setUp();
      await open();
      live.change(41, 14);
      await settle();
      await choose(1, 'Move to In progress');
      await answer('/api/v1/projects/7/board', LATER);
      expect(columns()).toEqual([['#2'], ['#1'], ['#3']]);

      await answer('/api/v1/stories/11/position', {});
      await answer('/api/v1/projects/7/board', { ...LATER, lastChange: 42 });
      expect(columns()[0]).toEqual(['#1', '#4']);
    });
  });

  describe('proposals', () => {
    const proposal = { author: 'Claude', userId: 5, batchId: 'b-1' };
    const PROPOSED = {
      stories: [
        testStory({ id: 11, ref: 1, title: 'Rotate keys' }),
        testStory({ id: 21, ref: 21, title: 'Export invoices', proposal }),
        testStory({ id: 22, ref: 22, title: 'Refund by email', proposal }),
      ],
    };
    const click = (page: HTMLElement, name: string) =>
      page.querySelector<HTMLElement>(`[aria-label="${name}"]`)?.click();

    it('shows them apart, and does not count them', async () => {
      const { page, open } = setUp();
      await open(PROPOSED);
      expect(page.querySelectorAll('app-proposal-card')).toHaveLength(2);
      expect(
        page.querySelector('.board-column__count')?.textContent?.trim(),
      ).toBe('1');
      expect(
        page.querySelector('.proposal-requests__text')?.textContent?.trim(),
      ).toBe('Claude proposes 2 stories');
      expect(page.querySelector('[aria-label="Move story 21"]')).toBeNull();
    });

    it('accepts one, which becomes one more story', async () => {
      const { page, open, answer, columns } = setUp();
      await open(PROPOSED);
      click(page, 'Accept story 21');
      await answer('/api/v1/stories/21/accept', {
        ...PROPOSED.stories[1],
        proposal: null,
      });
      expect(columns()[0]).toEqual(['#1', '#21']);
      expect(document.activeElement?.id).toBe('story-21');
      // For the one that is left, its card is enough.
      expect(page.querySelector('.proposal-requests')).toBeNull();
    });

    it('accepts all the ones of a request', async () => {
      const { page, open, answer, columns } = setUp();
      await open(PROPOSED);
      page
        .querySelector<HTMLElement>('.proposal-requests .tf-button--primary')
        ?.click();
      await answer('/api/v1/batches/b-1/accept', {
        stories: PROPOSED.stories
          .slice(1)
          .map((s) => ({ ...s, proposal: null })),
      });
      expect(columns()[0]).toEqual(['#1', '#21', '#22']);
      expect(page.querySelector('app-proposal-card')).toBeNull();
    });

    it('discards one only after asking', async () => {
      const { page, open, answer, backend, settle } = setUp();
      await open(PROPOSED);
      click(page, 'Discard story 21');
      await settle();
      backend.expectNone('/api/v1/stories/21/discard');
      const dialog = page.querySelector<HTMLDialogElement>('.confirm');
      expect(dialog?.textContent).toContain('Discard proposal #21?');
      if (dialog) {
        dialog.returnValue = 'confirm';
        dialog.open = false;
        dialog.dispatchEvent(new Event('close'));
      }
      await answer('/api/v1/stories/21/discard', null);
      expect(page.textContent).not.toContain('Export invoices');
    });

    it('undoes a request, and tells what stays', async () => {
      const { page, open, answer, settle } = setUp();
      await open(PROPOSED);
      click(page, 'Undo the request of Claude');
      await settle();
      const dialog = page.querySelector('app-undo-request-modal');
      dialog?.querySelector<HTMLElement>('.tf-button--primary')?.click();
      await answer('/api/v1/batches/b-1/undo', {
        undone: 1,
        kept: [
          {
            id: 22,
            ref: 22,
            title: 'Refund by email',
            changes: [
              {
                id: 9,
                type: 'EDITED',
                author: { user: BOARD.members[0], program: null, kind: null },
                createdAt: '2026-01-01T00:00:00Z',
                fields: [{ field: 'title', from: 'Refund', to: 'x' }],
                batchId: null,
                canUndo: false,
              },
            ],
          },
        ],
      });
      expect(dialog?.textContent).toContain('Request undone');
      expect(dialog?.textContent).toContain('#22');
      expect(dialog?.textContent).toContain('Maya Chen edited the title');
      await answer('/api/v1/projects/7/board', BOARD);
      expect(page.querySelector('app-proposal-card')).toBeNull();
    });
  });

  describe('new story', () => {
    async function openForm() {
      const board = setUp();
      await board.open();
      board.page
        .querySelector<HTMLElement>('.tf-screen-header__action')
        ?.click();
      await board.settle();
      const form = await vi.waitFor(() => {
        const found = board.page.querySelector<HTMLFormElement>(
          'app-create-story-modal form',
        );
        if (!found) throw new Error('The form is still loading');
        return found;
      });
      return {
        ...board,
        form,
        title: form.querySelector('input') as HTMLInputElement,
        async submit(title: string) {
          const input = form.querySelector('input') as HTMLInputElement;
          input.value = title;
          input.dispatchEvent(new Event('input'));
          form.dispatchEvent(new Event('submit'));
          await board.settle();
        },
      };
    }

    it('needs a title, and starts there', async () => {
      const { form, title, submit, backend } = await openForm();
      expect(document.activeElement).toBe(title);
      await submit('   ');
      expect(form.textContent).toContain('Write a title');
      backend.expectNone('/api/v1/stories');
    });

    it('adds the story to the board and closes', async () => {
      const { form, title, submit, answer, columns } = await openForm();
      await submit('  Export report  ');
      const request = await answer(
        '/api/v1/stories',
        testStory({ id: 14, ref: 4, title: 'Export report' }),
      );
      expect(request.body).toEqual({
        projectId: 7,
        sprintId: 3,
        title: 'Export report',
        description: null,
        assigneeId: null,
      });
      expect(columns()[0]).toEqual(['#1', '#2', '#4']);
      expect(form.closest('dialog')?.open).toBe(false);
      expect(title.value).toBe('');
    });

    it('suggests the sprint, and can go to the backlog instead', async () => {
      const { page, form, submit, answer, columns } = await openForm();
      const place = form.querySelector<HTMLSelectElement>('#new-story-place');
      if (!place) throw new Error('There is no place to choose');
      expect(place.value).toBe('3');

      place.value = '';
      place.dispatchEvent(new Event('input'));
      await submit('Export report');
      const request = await answer(
        '/api/v1/stories',
        testStory({ id: 14, ref: 4, sprintId: null }),
      );
      expect(request.body).toMatchObject({ sprintId: null });
      expect(columns()[0]).toEqual(['#1', '#2']);
      expect(page.querySelector('app-toast')?.textContent).toContain(
        '#4 was created in the backlog',
      );
    });

    it('keeps what was written when it fails', async () => {
      const { form, title, submit, answer } = await openForm();
      await submit('Export report');
      await answer('/api/v1/stories', null, 500);
      expect(form.textContent).toContain('Could not create the story');
      expect(form.closest('dialog')?.open).toBe(true);
      expect(title.value).toBe('Export report');
    });
  });
});
