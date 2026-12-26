import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { Story } from '../../core/models/story.model';
import { testPage } from '../../core/utils/testing-page.util';
import { testStory } from '../../core/utils/testing-story.util';
import { testToken } from '../../core/utils/testing-token.util';
import { ArchivedScreen } from './archived.screen';

const PROJECT = { id: 7, workspaceId: 1, name: 'Payments' };
const archived = (id: number) =>
  testStory({ id, archivedAt: '2026-02-01T12:00:00Z' });
const list = (page: number) =>
  `/api/v1/stories?projectId=7&archived=true&page=${page}&size=50`;

function setUp() {
  localStorage.setItem('teamflow-auth-token', testToken(60));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideIcons(TEAMFLOW_ICONS),
    ],
  });
  const fixture = TestBed.createComponent(ArchivedScreen);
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
  };
  return {
    page,
    answer,
    open: (stories: Story[]) =>
      answer('/api/v1/projects?size=100', testPage([PROJECT])).then(() =>
        answer(list(1), testPage(stories)),
      ),
    async click(text: string) {
      [...page.querySelectorAll('button')]
        .find((button) => button.textContent?.trim() === text)
        ?.click();
      await settle();
    },
  };
}

describe('ArchivedScreen', () => {
  it.each([
    [3, 'in its sprint'],
    [null, 'in the backlog'],
  ])('restores a story and says where it is (%s)', async (sprintId, place) => {
    const { page, answer, open, click } = setUp();
    await open([archived(1), archived(2)]);
    expect(page.textContent).toContain('Payments · 2 stories');
    expect(page.textContent).toContain('Archived Feb 1, 2026');

    await click('Restore');
    expect(page.textContent).toContain('Restoring…');
    await answer('/api/v1/stories/1/restore', testStory({ id: 1, sprintId }));

    expect(page.textContent).toContain(`#1 is back ${place}`);
    expect(page.querySelectorAll('app-archived-row')).toHaveLength(1);
    expect(document.activeElement?.id).toBe('restore-2');
  });

  it('keeps the story when it could not restore it', async () => {
    const { page, answer, open, click } = setUp();
    await open([archived(1)]);
    await click('Restore');
    await answer('/api/v1/stories/1/restore', null, 500);
    expect(page.textContent).toContain('Could not restore #1');
    expect(page.querySelectorAll('app-archived-row')).toHaveLength(1);
  });

  it('goes back a page when it empties the last one', async () => {
    const { page, answer, click } = setUp();
    await answer('/api/v1/projects?size=100', testPage([PROJECT]));
    const pages = { totalItems: 51, totalPages: 2 };
    await answer(list(1), { items: [archived(1)], page: 1, ...pages });
    await click('Older');
    await answer(list(2), { items: [archived(60)], page: 2, ...pages });
    expect(page.textContent).toContain('2 of 2');

    await click('Restore');
    await answer('/api/v1/stories/60/restore', testStory({ id: 60 }));
    await answer(list(1), testPage([archived(1)]));
    expect(page.textContent).toContain('#1');
    expect(page.querySelector('nav')).toBeNull();
  });

  it('tells an empty list from a failure', async () => {
    const { page, open } = setUp();
    await open([]);
    expect(page.textContent).toContain('Nothing is archived');
    expect(page.textContent).not.toContain('Could not load');
    TestBed.resetTestingModule();

    const failed = setUp();
    await failed.answer('/api/v1/projects?size=100', testPage([PROJECT]));
    await failed.answer(list(1), null, 500);
    expect(failed.page.textContent).toContain('Could not load the archived');
  });
});
