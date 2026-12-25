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
import { LiveService } from '../../core/services/live/live.service';
import { TestLive } from '../../core/utils/testing-live.util';
import { testPage } from '../../core/utils/testing-page.util';
import { testSprint } from '../../core/utils/testing-sprint.util';
import { testStory } from '../../core/utils/testing-story.util';
import { testToken } from '../../core/utils/testing-token.util';
import { BacklogScreen } from './backlog.screen';

const PROJECT = { id: 7, workspaceId: 1, name: 'Payments' };

const BACKLOG: ProjectStories = {
  project: PROJECT,
  sprint: testSprint(),
  openSprints: [
    testSprint(),
    testSprint({ id: 4, name: 'Sprint 2', status: 'PLANNED' }),
  ],
  stories: [1, 2, 3].map((id) => testStory({ id, sprintId: null })),
  members: [],
  lastChange: 40,
};

function setUp() {
  localStorage.setItem('teamflow-auth-token', testToken(60));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideIcons(TEAMFLOW_ICONS),
      { provide: LiveService, useValue: new TestLive() },
    ],
  });
  const fixture = TestBed.createComponent(BacklogScreen);
  document.body.append(fixture.nativeElement);
  const page = fixture.nativeElement as HTMLElement;

  const settle = async () => {
    for (let i = 0; i < 3; i++) await new Promise((done) => setTimeout(done));
  };
  const answer = async (url: string, body: object | null, status = 200) => {
    const request = await vi.waitFor(() =>
      TestBed.inject(HttpTestingController).expectOne(url),
    );
    request.flush(body, { status, statusText: 'x' });
    await settle();
    return request.request;
  };

  return {
    page,
    settle,
    answer,
    async open(backlog: Partial<ProjectStories> = {}) {
      await answer('/api/v1/projects?size=100', testPage([PROJECT]));
      await answer('/api/v1/projects/7/backlog', { ...BACKLOG, ...backlog });
    },
    rows: () =>
      [...page.querySelectorAll('.story-row__ref')].map((ref) =>
        ref.textContent?.trim(),
      ),
    async click(selector: string) {
      page.querySelector<HTMLElement>(selector)?.click();
      await settle();
    },
  };
}

describe('BacklogScreen', () => {
  afterEach(() => document.body.replaceChildren());

  it('lists the stories, and each opens over the backlog', async () => {
    const { page, open, rows } = setUp();
    await open();
    expect(rows()).toEqual(['#1', '#2', '#3']);
    expect(page.textContent).toContain('3 stories');
    expect(page.querySelector('#story-2')?.getAttribute('href')).toBe(
      '/backlog/stories/2',
    );
  });

  it('adds a story to the sprint', async () => {
    const { page, open, rows, click, answer } = setUp();
    await open();
    await click('[aria-label="Add story 2 to Sprint 1"]');
    expect(rows()).toEqual(['#1', '#3']);
    expect(document.activeElement?.id).toBe('story-3');

    const request = await answer('/api/v1/stories/2/place', {});
    expect(request.body).toEqual({ sprintId: 3, status: 'TODO' });
    expect(page.querySelector('app-toast')?.textContent).toContain(
      '#2 is now in Sprint 1',
    );
  });

  it('takes a story to a planned sprint from its menu', async () => {
    const { page, open, click, settle, answer } = setUp();
    await open();
    await click('[aria-label="Move story 1"]');
    [...document.querySelectorAll<HTMLElement>('[cdkMenuItem]')]
      .find((item) => item.textContent?.trim().endsWith('Move to Sprint 2'))
      ?.click();
    await settle();
    const request = await answer('/api/v1/stories/1/place', {});
    expect(request.body).toEqual({ sprintId: 4, status: 'TODO' });
    expect(page.querySelector('app-toast')?.textContent).toContain(
      '#1 is now in Sprint 2',
    );
  });

  it('brings the story back when the server refuses', async () => {
    const { page, open, rows, click, answer } = setUp();
    await open();
    await click('[aria-label="Add story 2 to Sprint 1"]');
    await answer('/api/v1/stories/2/place', null, 500);
    await answer('/api/v1/projects/7/backlog', BACKLOG);
    expect(rows()).toEqual(['#1', '#2', '#3']);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Could not move #2',
    );
  });

  it('reorders from the menu', async () => {
    const { open, rows, click, settle, answer } = setUp();
    await open();
    await click('[aria-label="Move story 3"]');
    [...document.querySelectorAll<HTMLElement>('[cdkMenuItem]')]
      .find((item) => item.textContent?.trim() === 'Move up')
      ?.click();
    await settle();
    expect(rows()).toEqual(['#1', '#3', '#2']);
    const request = await answer('/api/v1/stories/3/position', {});
    expect(request.body).toEqual({ status: 'TODO', afterId: 1 });
  });

  it('offers no sprint when none is active, and explains an empty list', async () => {
    const { page, open } = setUp();
    await open({ sprint: null, openSprints: [], stories: [] });
    expect(page.textContent).toContain('The backlog is empty');
    expect(page.querySelector('.story-row__add')).toBeNull();
  });

  it('shows an error instead of an empty list', async () => {
    const { page, answer } = setUp();
    await answer('/api/v1/projects?size=100', testPage([PROJECT]));
    await answer('/api/v1/projects/7/backlog', null, 500);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Could not load the backlog',
    );
  });
});
