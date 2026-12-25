import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  RouterOutlet,
  withComponentInputBinding,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import {
  ProjectStories,
  StoryDetail,
} from '../../core/models/project-stories.model';
import { StoryListService } from '../../core/services/story-list/story-list.service';
import { LiveService } from '../../core/services/live/live.service';
import { TestLive } from '../../core/utils/testing-live.util';
import { testPage } from '../../core/utils/testing-page.util';
import { testSprint } from '../../core/utils/testing-sprint.util';
import { testStory } from '../../core/utils/testing-story.util';
import { testToken } from '../../core/utils/testing-token.util';
import { BacklogService } from '../backlog/services/backlog/backlog.service';
import { StoryScreen } from './story.screen';

const STORY = testStory({
  id: 42,
  ref: 9,
  sprintId: null,
  title: 'Export report',
  description: 'As a CSV file',
  version: 1,
});
const DETAIL: StoryDetail = {
  story: STORY,
  project: { id: 7, workspaceId: 1, name: 'Payments' },
  sprint: testSprint(),
  openSprints: [
    testSprint(),
    testSprint({ id: 4, name: 'Sprint 2', status: 'PLANNED' }),
  ],
  storySprint: null,
  members: [{ id: 5, username: 'maya', displayName: 'Maya Chen' }],
};
const BACKLOG: ProjectStories = { ...DETAIL, stories: [STORY], lastChange: 40 };

@Component({
  imports: [RouterOutlet],
  providers: [
    BacklogService,
    { provide: StoryListService, useExisting: BacklogService },
  ],
  template: `<span class="behind">{{ titles() }}</span
    ><router-outlet />`,
})
class List {
  private readonly list = inject(StoryListService);
  protected readonly titles = () =>
    this.list
      .data()
      ?.stories.map((s) => s.title)
      .join();
}

async function openStory(
  detail: object | null = DETAIL,
  status = 200,
  query = '',
) {
  localStorage.setItem('teamflow-auth-token', testToken(60));
  const live = new TestLive();
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [
          {
            path: 'backlog',
            component: List,
            children: [
              {
                path: 'stories/:storyId',
                component: StoryScreen,
                canDeactivate: [unsavedChangesGuard],
              },
            ],
          },
        ],
        withComponentInputBinding(),
      ),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideIcons(TEAMFLOW_ICONS),
      { provide: LiveService, useValue: live },
    ],
  });
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise((done) => setTimeout(done));
  };
  const backend = TestBed.inject(HttpTestingController);
  const answer = async (
    method: string,
    url: string,
    body: object | null,
    code = 200,
  ) => {
    const request = await vi.waitFor(() => backend.expectOne({ method, url }));
    request.flush(body, { status: code, statusText: 'x' });
    await settle();
    return request.request;
  };

  const harness = await RouterTestingHarness.create();
  // Not awaited: it would wait for the requests that are answered below.
  harness.navigateByUrl(`/backlog/stories/42${query}`);
  await answer('GET', '/api/v1/projects?size=100', testPage([DETAIL.project]));
  await answer('GET', '/api/v1/projects/7/backlog', BACKLOG);
  await answer('GET', '/api/v1/stories/42', detail, status);

  const page = harness.fixture.nativeElement as HTMLElement;
  const button = (name: string) =>
    [...page.querySelectorAll('button')].find(
      (b) => (b.ariaLabel ?? b.textContent)?.trim() === name,
    );

  return {
    page,
    live,
    backend,
    answer,
    settle,
    url: () => TestBed.inject(Router).url,
    behind: () => page.querySelector('.behind')?.textContent,
    async click(name: string) {
      button(name)?.click();
      await settle();
    },
    async write(title: string) {
      button('Edit')?.click();
      await settle();
      const input = page.querySelector('#story-title') as HTMLInputElement;
      input.value = title;
      input.dispatchEvent(new Event('input'));
      await settle();
      return input;
    },
    async save() {
      page.querySelector('.story-edit')?.dispatchEvent(new Event('submit'));
      await settle();
    },
    /** Answers the question that is open. */
    async decide(answer: 'confirm' | 'cancel') {
      const dialog = page.querySelector<HTMLDialogElement>('.confirm[open]');
      if (!dialog) throw new Error('Nothing was asked');
      dialog.close(answer);
      await settle();
    },
  };
}

describe('StoryScreen', () => {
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
  beforeEach(() => localStorage.clear());

  it('shows the story, and closes back to its list', async () => {
    const { page, click, url } = await openStory();
    expect(page.querySelector('#story-heading')?.textContent).toBe(
      'Export report',
    );
    expect(page.textContent).toContain('As a CSV file');
    expect(page.textContent).toContain('Unassigned');
    expect(document.title).toBe('#9 Export report · TeamFlow');
    await click('Close story');
    expect(url()).toBe('/backlog');
  });

  it('goes to a planned sprint', async () => {
    const { page, answer, settle } = await openStory();
    const place = page.querySelector('#story-place') as HTMLSelectElement;
    place.value = '4';
    place.dispatchEvent(new Event('change'));
    await settle();
    const moved = { ...STORY, sprintId: 4, version: 2 };
    const request = await answer('PATCH', '/api/v1/stories/42/place', moved);
    expect(request.body).toEqual({ sprintId: 4, status: 'TODO' });
    expect(place.value).toBe('4');
  });

  it('is read only in a finished sprint, also with a link to edit it', async () => {
    const closed = testSprint({ id: 2, name: 'Sprint 0', status: 'CLOSED' });
    const { page } = await openStory(
      {
        ...DETAIL,
        story: { ...STORY, sprintId: 2, status: 'DONE' },
        storySprint: closed,
      },
      200,
      '?edit=true',
    );
    expect(page.textContent).toContain('Sprint 0 · Finished');
    expect(page.querySelector('#story-place')).toBeNull();
    expect(page.querySelector('.story__actions')).toBeNull();
    expect(page.querySelector('.story-edit')).toBeNull();
  });

  it.each([
    [404, 'Story not found'],
    [400, 'Story not found'],
    [500, 'Could not load the story'],
  ])('explains a %i', async (status, message) => {
    const { page } = await openStory(null, status);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(message);
  });

  it('saves the changes, here and in the list behind', async () => {
    const { page, write, save, answer, behind } = await openStory();
    await write('  Export the report  ');
    await save();
    const request = await answer('PUT', '/api/v1/stories/42', {
      ...STORY,
      title: 'Export the report',
      version: 2,
    });
    expect(request.body).toEqual({
      version: 1,
      title: 'Export the report',
      description: 'As a CSV file',
      assigneeId: null,
    });
    expect(page.querySelector('#story-heading')?.textContent).toBe(
      'Export the report',
    );
    expect(behind()).toBe('Export the report');
  });

  describe('when somebody else changed it first', () => {
    const THEIRS = { ...STORY, title: 'Export to PDF', version: 2 };

    async function conflict() {
      const story = await openStory();
      const input = await story.write('Export to Excel');
      await story.save();
      await story.answer('PUT', '/api/v1/stories/42', null, 409);
      await story.answer('GET', '/api/v1/stories/42', {
        ...DETAIL,
        story: THEIRS,
      });
      return { ...story, input };
    }

    it('warns, shows their text and keeps mine', async () => {
      const { page, input } = await conflict();
      const alert = page.querySelector('[role=alert]')?.textContent;
      expect(alert).toContain('Someone else changed this story');
      expect(alert).toContain('Export to PDF');
      // Only what is different.
      expect(alert).not.toContain('As a CSV file');
      expect(input.value).toBe('Export to Excel');
    });

    it('can save mine over theirs', async () => {
      const { save, answer, behind } = await conflict();
      await save();
      const request = await answer('PUT', '/api/v1/stories/42', {
        ...THEIRS,
        title: 'Export to Excel',
        version: 3,
      });
      expect(request.body).toMatchObject({
        version: 2,
        title: 'Export to Excel',
      });
      expect(behind()).toBe('Export to Excel');
    });

    it('keeps what they changed and I did not', async () => {
      const { page, write, save, answer } = await openStory();
      await write('Export to Excel');
      await save();
      await answer('PUT', '/api/v1/stories/42', null, 409);
      const theirs = { ...THEIRS, assigneeId: 5 };
      await answer('GET', '/api/v1/stories/42', { ...DETAIL, story: theirs });

      const labels = [...page.querySelectorAll('.story-edit__label')];
      expect(
        labels.map((label) => label.textContent?.trim().replace(/\s+/g, ' ')),
      ).toEqual(['Title · yours replaces it', 'Assignee · stays']);
      const assignee = page.querySelector<HTMLSelectElement>('#story-assignee');
      expect(assignee?.value).toBe('5');

      await save();
      const request = await answer('PUT', '/api/v1/stories/42', theirs);
      expect(request.body).toEqual({
        version: 2,
        title: 'Export to Excel',
        description: 'As a CSV file',
        assigneeId: 5,
      });
    });

    it('can keep theirs', async () => {
      const { page, click, behind } = await conflict();
      await click('Keep theirs and discard mine');
      expect(page.querySelector('#story-heading')?.textContent).toBe(
        'Export to PDF',
      );
      expect(behind()).toBe('Export to PDF');
    });
  });

  it.each([
    [404, 'This story was archived'],
    [500, 'Could not save the story'],
  ])('keeps the text when saving answers %i', async (status, message) => {
    const { page, write, save, answer } = await openStory();
    const input = await write('Export to Excel');
    await save();
    await answer('PUT', '/api/v1/stories/42', null, status);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(message);
    expect(input.value).toBe('Export to Excel');
  });

  it('asks before losing what was written', async () => {
    const { page, write, click, decide, url } = await openStory();
    const input = await write('Export to Excel');
    await click('Close story');
    await decide('cancel');
    expect(url()).toBe('/backlog/stories/42');
    expect(input.value).toBe('Export to Excel');

    await click('Cancel');
    await decide('confirm');
    expect(page.querySelector('.story-edit')).toBeNull();
    await click('Close story');
    expect(url()).toBe('/backlog');
  });

  describe('live changes', () => {
    const THEIRS = { ...STORY, title: 'Export to PDF', version: 2 };

    it('shows what others change in this story, and nothing else', async () => {
      const { page, live, settle, answer, backend } = await openStory();
      live.change(41, 7);
      await answer('GET', '/api/v1/projects/7/backlog', {
        ...BACKLOG,
        lastChange: 41,
      });
      backend.expectNone('/api/v1/stories/42');

      live.change(42, 42);
      await answer('GET', '/api/v1/stories/42', { ...DETAIL, story: THEIRS });
      await settle();
      expect(page.querySelector('#story-heading')?.textContent).toBe(
        'Export to PDF',
      );
    });

    it('does not touch what is being written', async () => {
      const story = await openStory();
      const input = await story.write('Export to Excel');
      story.live.change(41, 42);
      await story.settle();
      story.backend.expectNone('/api/v1/stories/42');
      expect(input.value).toBe('Export to Excel');

      // Saving is what tells, as always.
      await story.save();
      const request = await story.answer(
        'PUT',
        '/api/v1/stories/42',
        null,
        409,
      );
      expect(request.body).toMatchObject({ version: 1 });
      await story.answer('GET', '/api/v1/stories/42', {
        ...DETAIL,
        story: THEIRS,
      });
      expect(story.page.querySelector('[role=alert]')?.textContent).toContain(
        'Someone else changed this story',
      );
      expect(input.value).toBe('Export to Excel');
    });

    it('catches up when the form closes', async () => {
      const { page, write, live, click, decide, answer } = await openStory();
      await write('Export to Excel');
      live.change(41, 42);
      await click('Cancel');
      await decide('confirm');
      await answer('GET', '/api/v1/stories/42', { ...DETAIL, story: THEIRS });
      expect(page.querySelector('#story-heading')?.textContent).toBe(
        'Export to PDF',
      );
    });
  });

  it('saves over a new version that says the same', async () => {
    const { write, save, answer, behind } = await openStory();
    await write('Export to Excel');
    await save();
    await answer('PUT', '/api/v1/stories/42', null, 409);
    await answer('GET', '/api/v1/stories/42', {
      ...DETAIL,
      story: { ...STORY, version: 2 },
    });
    const request = await answer('PUT', '/api/v1/stories/42', {
      ...STORY,
      title: 'Export to Excel',
      version: 3,
    });
    expect(request.body).toMatchObject({ version: 2 });
    expect(behind()).toBe('Export to Excel');
  });

  describe('a proposal', () => {
    const proposal = { author: 'Claude', userId: 5, batchId: 'b-1' };
    const PROPOSED = { ...DETAIL, story: { ...STORY, proposal } };

    it('says who proposes it, and has no place until it is accepted', async () => {
      const { page, click, answer } = await openStory(PROPOSED);
      expect(page.querySelector('.story__proposal')?.textContent).toContain(
        'Proposed by Claude, for Maya Chen',
      );
      expect(page.querySelector('#story-place')).toBeNull();

      await click('Accept');
      await answer('POST', '/api/v1/stories/42/accept', STORY);
      expect(page.querySelector('.story__proposal')).toBeNull();
      expect(page.querySelector('#story-place')).not.toBeNull();
    });

    it('goes away when it is discarded', async () => {
      const { click, decide, answer, url, behind } = await openStory(PROPOSED);
      await click('Discard');
      await decide('confirm');
      await answer('POST', '/api/v1/stories/42/discard', null);
      expect(url()).toBe('/backlog');
      expect(behind()).toBe('');
    });

    it('opens its form from the card', async () => {
      const { page } = await openStory(PROPOSED, 200, '?edit=true');
      expect(page.querySelector('.story-edit')).not.toBeNull();
    });
  });

  it('tells who changed it, and undoes what a program did', async () => {
    const { page, click, answer } = await openStory();
    const [maya] = DETAIL.members;
    const change = {
      createdAt: '2026-01-02T00:00:00Z',
      type: 'EDITED',
      batchId: null,
      canUndo: false,
    };
    await answer(
      'GET',
      '/api/v1/stories/42/history?size=100',
      testPage([
        {
          ...change,
          id: 3,
          author: { user: maya, program: 'Claude', kind: 'ASSISTANT' },
          fields: [
            { field: 'title', from: 'Report', to: 'Export report' },
            { field: 'assignee', from: 'Maya Chen', to: null },
          ],
          batchId: 'b-1',
          canUndo: true,
        },
        {
          ...change,
          id: 2,
          type: 'MOVED',
          author: { user: maya, program: null, kind: null },
          fields: [{ field: 'status', from: 'IN_PROGRESS', to: 'TODO' }],
        },
      ]),
    );
    const lines = [...page.querySelectorAll('.change-list__change')].map(
      (line) => line.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(lines[0]).toContain(
      'Claude, for Maya Chen edited the title and assignee',
    );
    expect(lines[0]).toContain('Assignee: Maya Chen → Unassigned');
    expect(lines[1]).toContain('Maya Chen moved it');
    expect(lines[1]).toContain('Column: In progress → Todo');
    expect(lines[1]).not.toContain('Undo');

    await click('Undo request');
    page
      .querySelector<HTMLElement>('app-undo-request-modal .tf-button--primary')
      ?.click();
    await answer('POST', '/api/v1/batches/b-1/undo', { undone: 1, kept: [] });
    expect(
      page.querySelector<HTMLDialogElement>('app-undo-request-modal dialog')
        ?.open,
    ).toBe(false);
  });

  it('moves it to a column of the sprint', async () => {
    const { page, answer, behind } = await openStory();
    const place = page.querySelector('#story-place') as HTMLSelectElement;
    expect(place.value).toBe('BACKLOG');
    place.value = 'IN_PROGRESS';
    place.dispatchEvent(new Event('change'));
    const request = await answer('PATCH', '/api/v1/stories/42/place', {
      ...STORY,
      sprintId: 3,
      status: 'IN_PROGRESS',
    });
    expect(request.body).toEqual({ sprintId: 3, status: 'IN_PROGRESS' });
    expect(behind()).toBe('');
  });

  it('shows the real place when it could not be moved', async () => {
    const { page, answer } = await openStory();
    const place = page.querySelector('#story-place') as HTMLSelectElement;
    place.value = 'DONE';
    place.dispatchEvent(new Event('change'));
    await answer('PATCH', '/api/v1/stories/42/place', null, 500);
    expect(place.value).toBe('BACKLOG');
    expect(page.textContent).toContain('Could not move the story');
  });

  it('archives it only after confirming', async () => {
    const { click, decide, backend, answer, behind, url } = await openStory();
    await click('Archive');
    await decide('cancel');
    backend.expectNone('/api/v1/stories/42/archive');

    await click('Archive');
    await decide('confirm');
    await answer('POST', '/api/v1/stories/42/archive', null, 204);
    expect(url()).toBe('/backlog');
    expect(behind()).toBe('');
  });
});
