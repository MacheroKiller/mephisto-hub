import { Page, Route } from '@playwright/test';

type Status = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface FakeStory {
  id: number;
  projectId: number;
  ref: number;
  sprintId: number | null;
  assigneeId: number | null;
  title: string;
  description: string | null;
  status: Status;
  version: number;
  createdAt: string;
  updatedAt: string;
}

const PROJECT = { id: 1, workspaceId: 1, name: 'Checkout platform' };
const SPRINT = {
  id: 14,
  name: 'Sprint 14',
  startsOn: '2026-12-14',
  endsOn: '2026-12-28',
};
const MEMBERS = [
  { id: 1, username: 'maya', displayName: 'Maya Chen' },
  { id: 2, username: 'tomas', displayName: 'Tomás Okafor' },
];

const FAR_FUTURE = 4_000_000_000;
// Unsigned: the app only reads when it expires.
const TOKEN = `header.${btoa(JSON.stringify({ exp: FAR_FUTURE }))}.signature`;

/** The backend of TeamFlow, in memory. Each test starts with its own. */
export class FakeApi {
  readonly stories: FakeStory[] = [];
  private listsAllowed = Promise.resolve();

  /** Answers every call of the page, which starts with an open session. */
  async install(page: Page): Promise<void> {
    await page.addInitScript(
      (token) => localStorage.setItem('teamflow-auth-token', token),
      TOKEN,
    );
    await page.route('**/api/**', (route) => this.answer(route));
  }

  /** Adds stories at the end of the sprint or of the backlog. */
  add(
    titles: string[],
    status: Status = 'TODO',
    sprintId: number | null = SPRINT.id,
  ): void {
    titles.forEach((title) =>
      this.create({ title, status, sprintId, description: null }),
    );
  }

  addToBacklog(...titles: string[]): void {
    this.add(titles, 'TODO', null);
  }

  /** The board and the backlog keep loading until the returned call. */
  holdLists(): () => void {
    let release!: () => void;
    this.listsAllowed = new Promise((resolve) => (release = resolve));
    return release;
  }

  /** As if another person had saved the story from another computer. */
  editAsSomeoneElse(id: number, values: Partial<FakeStory>): void {
    const story = this.find(id);
    if (story) Object.assign(story, values, { version: story.version + 1 });
  }

  titles(status: Status): string[] {
    return this.stories
      .filter((s) => s.status === status && s.sprintId !== null)
      .map((s) => s.title);
  }

  backlogTitles(): string[] {
    return this.stories.filter((s) => s.sprintId === null).map((s) => s.title);
  }

  private create(values: Partial<FakeStory>): FakeStory {
    const id = Math.max(0, ...this.stories.map((s) => s.id)) + 1;
    const now = '2026-12-15T09:30:00Z';
    const story: FakeStory = {
      id,
      projectId: PROJECT.id,
      ref: id,
      sprintId: null,
      assigneeId: null,
      title: '',
      description: null,
      status: 'TODO',
      version: 0,
      createdAt: now,
      updatedAt: now,
      ...values,
    };
    this.stories.push(story);
    return story;
  }

  private async answer(route: Route): Promise<void> {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    const body = request.postDataJSON() ?? {};
    const call = `${request.method()} ${path.replace(/\/\d+/, '/:id')}`;
    const story = this.find(Number(path.match(/\/stories\/(\d+)/)?.[1]));
    if (call.includes('/stories/:id') && !story) {
      return route.fulfill({ status: 404 });
    }

    switch (call) {
      case 'GET /me':
        return route.fulfill({ json: MEMBERS[0] });
      case 'GET /projects':
        return route.fulfill({ json: [PROJECT] });
      case 'GET /projects/:id/board':
        await this.listsAllowed;
        return route.fulfill({ json: this.list(SPRINT.id) });
      case 'GET /projects/:id/backlog':
        await this.listsAllowed;
        return route.fulfill({ json: this.list(null) });
      case 'POST /stories':
        return route.fulfill({ status: 201, json: this.create(body) });
    }
    if (!story) return route.fulfill({ status: 404 });

    switch (call) {
      case 'GET /stories/:id':
        return route.fulfill({
          json: { story, project: PROJECT, sprint: SPRINT, members: MEMBERS },
        });
      case 'PUT /stories/:id':
        if (body.version !== story.version) {
          return route.fulfill({ status: 409 });
        }
        Object.assign(story, body, { version: story.version + 1 });
        return route.fulfill({ json: story });
      case 'PATCH /stories/:id/position':
        this.remove(story);
        story.status = body.status;
        this.insertAfter(story, body.afterId);
        return route.fulfill({ json: story });
      case 'PATCH /stories/:id/place':
        this.remove(story);
        Object.assign(story, body);
        this.stories.push(story);
        return route.fulfill({ json: story });
      case 'POST /stories/:id/archive':
        this.remove(story);
        return route.fulfill({ status: 204 });
      default:
        return route.fulfill({ status: 404 });
    }
  }

  private list(sprintId: number | null) {
    return {
      project: PROJECT,
      sprint: SPRINT,
      members: MEMBERS,
      stories: this.stories.filter((s) => s.sprintId === sprintId),
    };
  }

  private find(id: number): FakeStory | undefined {
    return this.stories.find((s) => s.id === id);
  }

  private remove(story: FakeStory): void {
    this.stories.splice(this.stories.indexOf(story), 1);
  }

  private insertAfter(story: FakeStory, afterId: number | null): void {
    const index = this.stories.findIndex((s) => s.id === afterId);
    this.stories.splice(index + 1, 0, story);
  }
}
