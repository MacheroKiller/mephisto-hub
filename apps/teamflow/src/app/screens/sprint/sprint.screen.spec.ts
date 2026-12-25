import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { ProjectStories } from '../../core/models/project-stories.model';
import { Sprint, SprintReport } from '../../core/models/sprint.model';
import { LiveService } from '../../core/services/live/live.service';
import { TestLive } from '../../core/utils/testing-live.util';
import { testPage } from '../../core/utils/testing-page.util';
import { testSprint } from '../../core/utils/testing-sprint.util';
import { testStory } from '../../core/utils/testing-story.util';
import { testToken } from '../../core/utils/testing-token.util';
import { SprintScreen } from './sprint.screen';

const PROJECT = { id: 7, workspaceId: 1, name: 'Payments' };
const MAYA = { id: 5, username: 'maya', displayName: 'Maya Chen' };
const PLANNED = testSprint({ id: 9, name: 'Sprint 9', status: 'PLANNED' });
const ACTIVE = testSprint({ id: 3, name: 'Sprint 1' });

const STORIES: ProjectStories = {
  project: PROJECT,
  sprint: ACTIVE,
  openSprints: [ACTIVE, PLANNED],
  stories: [1, 2].map((id) => testStory({ id, sprintId: 9 })),
  members: [MAYA],
  lastChange: 40,
};

function report(sprint: Sprint, values: Partial<SprintReport> = {}) {
  const none = { total: 0, todo: 0, inProgress: 0, done: 0 };
  return {
    sprint,
    project: PROJECT,
    totals: none,
    byAssignee: [],
    done: [],
    pending: [],
    ...values,
  };
}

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
  const fixture = TestBed.createComponent(SprintScreen);
  fixture.componentRef.setInput('sprintId', '9');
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
  return {
    page,
    live,
    answer,
    settle,
    text: () => page.textContent?.replace(/\s+/g, ' ') ?? '',
    async open(body: object | null, status = 200) {
      await answer('/api/v1/projects?size=100', testPage([PROJECT]));
      await answer('/api/v1/sprints/9/report', body, status);
    },
  };
}

describe('SprintScreen', () => {
  afterEach(() => document.body.replaceChildren());

  it('lists the stories of a planned sprint, which cannot start yet', async () => {
    const { page, open, answer, text } = setUp();
    await open(report(PLANNED));
    await answer('/api/v1/sprints/9/stories', STORIES);
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Sprint 9');
    expect(page.querySelector('#story-2')?.getAttribute('href')).toBe(
      '/sprints/9/stories/2',
    );
    expect(text()).toContain('Finish Sprint 1 first');
    expect(page.querySelector('[aria-label="Start Sprint 9"]')).toBeNull();
  });

  it('sends a story to another place from its menu', async () => {
    const { page, open, answer, settle } = setUp();
    await open(report(PLANNED));
    await answer('/api/v1/sprints/9/stories', STORIES);
    page.querySelector<HTMLElement>('[aria-label="Move story 1"]')?.click();
    await settle();
    const items = [
      ...document.querySelectorAll<HTMLElement>('[role=menuitem]'),
    ];
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Move to Sprint 1',
      'Move to Backlog',
      'Move up',
      'Move down',
    ]);
    items[1].click();
    await settle();
    const request = await answer('/api/v1/stories/1/place', {});
    expect(request.body).toEqual({ sprintId: null, status: 'TODO' });
  });

  it('shows the report of a finished sprint, which does not change', async () => {
    const closed = testSprint({
      id: 9,
      name: 'Sprint 9',
      goal: 'Refunds without help',
      status: 'CLOSED',
      finishedAt: '2026-12-12T12:00:00Z',
    });
    const totals = { total: 2, todo: 0, inProgress: 1, done: 1 };
    const { page, open, text } = setUp();
    await open(
      report(closed, {
        totals,
        byAssignee: [{ assignee: MAYA, totals }],
        done: [
          { id: 1, ref: 1, title: 'Retry', status: 'DONE', assigneeId: 5 },
        ],
        pending: [
          {
            id: 2,
            ref: 2,
            title: 'Export',
            status: 'IN_PROGRESS',
            assigneeId: null,
          },
        ],
      }),
    );
    expect(text()).toContain('Refunds without help');
    expect(text()).toContain('1 of 2 done');
    expect(text()).toContain('Not done 1');
    expect(text()).toContain('As they were when the sprint finished');
    expect(page.querySelector('app-sprint-actions')).toBeNull();
    expect(page.querySelector('#story-1')?.getAttribute('href')).toBe(
      '/sprints/9/stories/1',
    );
  });

  it('becomes a report when somebody starts it', async () => {
    const { page, live, open, answer } = setUp();
    await open(report(PLANNED));
    await answer('/api/v1/sprints/9/stories', {
      ...STORIES,
      sprint: null,
      openSprints: [PLANNED],
    });
    expect(page.querySelector('[aria-label="Start Sprint 9"]')).not.toBeNull();
    live.change(41, null);
    await answer(
      '/api/v1/sprints/9/report',
      report({ ...PLANNED, status: 'ACTIVE' }),
    );
    expect(page.querySelector('app-sprint-report')).not.toBeNull();
    expect(page.querySelector('[aria-label="Finish Sprint 9"]')).not.toBeNull();
  });

  it.each([
    [404, 'Sprint not found'],
    [500, 'Could not load the sprint'],
  ])('explains a %i', async (status, message) => {
    const { open, text } = setUp();
    await open(null, status);
    expect(text()).toContain(message);
  });
});
