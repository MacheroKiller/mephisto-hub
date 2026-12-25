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
  archivedAt: string | null;
  proposal: { author: string; userId: number; batchId: string } | null;
}

export interface FakeToken {
  id: number;
  kind: 'PROGRAM' | 'ASSISTANT';
  name: string;
  hint: string;
  scope: 'READ' | 'READ_WRITE';
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
}

const PROJECT = { id: 1, workspaceId: 1, name: 'Checkout platform' };
const SPRINT = {
  id: 14,
  name: 'Sprint 14',
  startsOn: '2026-12-14',
  endsOn: '2026-12-28',
  status: 'ACTIVE',
};
const MEMBERS = [
  { id: 1, username: 'maya', displayName: 'Maya Chen' },
  { id: 2, username: 'tomas', displayName: 'Tomás Okafor' },
];

const FAR_FUTURE = 4_000_000_000;
// Unsigned: the app only reads when it expires.
const TOKEN = `header.${btoa(JSON.stringify({ exp: FAR_FUTURE }))}.signature`;

export const NEW_TOKEN = 'tf_pat_3nJ0c5kq8Yv2LmR7tWb1ZdXs6HpQf4UgAe9iOoN_x9Qe';

function page<T>(items: T[]) {
  return { items, page: 1, totalItems: items.length, totalPages: 1 };
}

/** The backend of TeamFlow, in memory. Each test starts with its own. */
export class FakeApi {
  readonly stories: FakeStory[] = [];
  /** The last archived first. */
  readonly archived: FakeStory[] = [];
  readonly tokens: FakeToken[] = [];
  private listsAllowed = Promise.resolve();
  /** Grows with each change, as the ids of the real one. */
  private lastChange = 1;
  private toldChange = 1;
  private readonly boards: ((changed: number) => void)[] = [];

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

  addArchived(...titles: string[]): void {
    this.add(titles, 'TODO', null);
    this.stories.splice(-titles.length).forEach((s) => this.archive(s));
  }

  addToken(values: Partial<FakeToken> = {}): FakeToken {
    const token: FakeToken = {
      id: Math.max(0, ...this.tokens.map((t) => t.id)) + 1,
      kind: 'PROGRAM',
      name: 'Weekly report',
      hint: 'tf_pat_…x9Qe',
      scope: 'READ',
      createdAt: '2026-12-15T12:00:00Z',
      expiresAt: '2099-03-15T12:00:00Z',
      lastUsedAt: null,
      ...values,
    };
    this.tokens.unshift(token);
    return token;
  }

  /** Every list keeps loading until the returned call. */
  holdLists(): () => void {
    let release!: () => void;
    this.listsAllowed = new Promise((resolve) => (release = resolve));
    return release;
  }

  /** As if another person had saved the story from another computer. */
  editAsSomeoneElse(id: number, values: Partial<FakeStory>): void {
    const story = this.find(id);
    if (!story) return;
    Object.assign(story, values, { version: story.version + 1 });
    this.changed(id);
  }

  /** As if an assistant had proposed several stories in one request. */
  propose(titles: string[], sprintId: number | null = SPRINT.id): void {
    const batchId = `batch-${this.lastChange}`;
    const proposal = { author: 'Claude', userId: 1, batchId };
    titles.forEach((title) => this.create({ title, sprintId, proposal }));
    this.changed();
  }

  /** The open boards learn it, as from the real server. */
  private changed(storyId?: number): void {
    this.lastChange++;
    if (this.boards.length) this.toldChange = this.lastChange;
    this.boards.splice(0).forEach((tell) => tell(storyId ?? 0));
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
    const id =
      Math.max(0, ...[...this.stories, ...this.archived].map((s) => s.id)) + 1;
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
      archivedAt: null,
      proposal: null,
      ...values,
    };
    this.stories.push(story);
    return story;
  }

  private async answer(route: Route): Promise<void> {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/v1', '');
    const body = request.postDataJSON() ?? {};
    const call = `${request.method()} ${path.replace(/\/(\d+|batch-\d+)/, '/:id')}`;
    const story = this.find(Number(path.match(/\/stories\/(\d+)/)?.[1]));
    if (call.includes('/stories/:id') && !call.endsWith('/restore') && !story) {
      return route.fulfill({ status: 404 });
    }

    switch (call) {
      case 'GET /me':
        return route.fulfill({ json: MEMBERS[0] });
      case 'GET /projects':
        return route.fulfill({ json: page([PROJECT]) });
      case 'GET /projects/:id/board':
        await this.listsAllowed;
        return route.fulfill({ json: this.list(SPRINT.id) });
      case 'GET /projects/:id/backlog':
        await this.listsAllowed;
        return route.fulfill({ json: this.list(null) });
      case 'GET /stories':
        await this.listsAllowed;
        return route.fulfill({ json: page(this.archived) });
      case 'POST /stories/:id/restore': {
        const [restored] = this.archived.splice(
          this.archived.findIndex((s) => path.includes(`/${s.id}/`)),
          1,
        );
        this.stories.push({ ...restored, archivedAt: null });
        return route.fulfill({ json: restored });
      }
      // A fulfilled route cannot stay open: it ends with each event, and the
      // page connects again.
      case 'GET /projects/:id/events': {
        // What changed while it was away is told at once.
        const isLate = this.toldChange < this.lastChange;
        this.toldChange = this.lastChange;
        const storyId = isLate
          ? 0
          : await new Promise<number>((tell) => this.boards.push(tell));
        return route.fulfill({
          contentType: 'text/event-stream',
          body: `id:${this.lastChange}\ndata:${JSON.stringify(storyId ? { storyId } : {})}\n\n`,
        });
      }
      case 'POST /batches/:id/accept': {
        const stories = this.stories.filter((s) =>
          path.includes(`/${s.proposal?.batchId}/`),
        );
        stories.forEach((s) => (s.proposal = null));
        return route.fulfill({ json: { stories } });
      }
      case 'POST /batches/:id/undo': {
        const stories = this.stories.filter((s) =>
          path.includes(`/${s.proposal?.batchId}/`),
        );
        stories.forEach((s) => this.remove(s));
        return route.fulfill({ json: { undone: stories.length, kept: [] } });
      }
      case 'GET /tokens':
        await this.listsAllowed;
        return route.fulfill({ json: page(this.tokens) });
      case 'POST /tokens':
        return route.fulfill({
          status: 201,
          json: {
            token: NEW_TOKEN,
            details: this.addToken({
              kind: body.kind,
              name: body.name,
              scope: body.scope,
            }),
          },
        });
      case 'DELETE /tokens/:id': {
        const id = Number(path.split('/')[2]);
        this.tokens.splice(
          this.tokens.findIndex((t) => t.id === id),
          1,
        );
        return route.fulfill({ status: 204 });
      }
      case 'POST /stories':
        return route.fulfill({ status: 201, json: this.create(body) });
    }
    if (!story) return route.fulfill({ status: 404 });

    switch (call) {
      case 'GET /stories/:id':
        return route.fulfill({
          json: { story, project: PROJECT, sprint: SPRINT, members: MEMBERS },
        });
      case 'GET /stories/:id/history':
        return route.fulfill({ json: page([]) });
      case 'POST /stories/:id/accept':
        story.proposal = null;
        return route.fulfill({ json: story });
      case 'POST /stories/:id/discard':
        this.remove(story);
        return route.fulfill({ status: 204 });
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
        this.archive(story);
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
      lastChange: this.lastChange,
      stories: this.stories.filter((s) => s.sprintId === sprintId),
    };
  }

  private archive(story: FakeStory): void {
    this.archived.unshift({ ...story, archivedAt: '2026-12-20T12:00:00Z' });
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
