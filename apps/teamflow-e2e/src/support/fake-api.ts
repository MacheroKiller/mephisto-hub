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

export interface FakeSprint {
  id: number;
  projectId: number;
  name: string;
  goal: string | null;
  startsOn: string | null;
  endsOn: string | null;
  status: 'PLANNED' | 'ACTIVE' | 'CLOSED';
  finishedAt: string | null;
  /** What it did not finish, as it was then. */
  unfinished: FakeStory[];
}

const SPRINT: FakeSprint = {
  id: 14,
  projectId: 1,
  name: 'Sprint 14',
  goal: null,
  startsOn: '2026-12-14',
  endsOn: '2026-12-28',
  status: 'ACTIVE',
  finishedAt: null,
  unfinished: [],
};
interface FakeMember {
  id: number;
  username: string;
  displayName: string;
  role: 'OWNER' | 'MEMBER';
}

const MEMBERS: FakeMember[] = [
  { id: 1, username: 'maya', displayName: 'Maya Chen', role: 'OWNER' },
  { id: 2, username: 'tomas', displayName: 'Tomás Okafor', role: 'MEMBER' },
];
const OUTSIDER: FakeMember = {
  id: 3,
  username: 'ines',
  displayName: 'Inés Duarte',
  role: 'MEMBER',
};

const FAR_FUTURE = 4_000_000_000;
// Unsigned: the app only reads when it expires and whose it is.
const token = (version: number) =>
  `header.${btoa(JSON.stringify({ sub: 'maya', ver: version, exp: FAR_FUTURE }))}.signature`;
export const PASSWORD = 'correct horse battery';
/** The one of every email. */
export const CODE = '042917';

export const NEW_TOKEN = 'tf_pat_3nJ0c5kq8Yv2LmR7tWb1ZdXs6HpQf4UgAe9iOoN_x9Qe';

function page<T>(items: T[]) {
  return { items, page: 1, totalItems: items.length, totalPages: 1 };
}

function count(stories: FakeStory[]) {
  const of = (status: Status) =>
    stories.filter((s) => s.status === status).length;
  return {
    total: stories.length,
    todo: of('TODO'),
    inProgress: of('IN_PROGRESS'),
    done: of('DONE'),
  };
}

/** The backend of TeamFlow, in memory. Each test starts with its own. */
export class FakeApi {
  readonly stories: FakeStory[] = [];
  /** The last archived first. */
  readonly archived: FakeStory[] = [];
  readonly tokens: FakeToken[] = [];
  readonly projects = [{ id: 1, workspaceId: 1, name: 'Checkout platform' }];
  readonly sprints: FakeSprint[] = [{ ...SPRINT }];
  readonly members = MEMBERS.map((m) => ({ ...m }));
  me = this.members[0];
  /** How many times the password has changed: only the last session works. */
  sessionVersion = 0;
  readonly email: {
    email: string | null;
    pendingEmail: string | null;
    available: boolean;
  } = { email: null, pendingEmail: null, available: true };
  /** The emails that asked for a code to recover their password. */
  readonly recoveries: string[] = [];
  /** What the server says when somebody asks for codes too fast. */
  wait: string | null = null;
  /** What the server says when nothing else fits. */
  full: string | null = null;
  private listsAllowed = Promise.resolve();
  /** Grows with each change, as the ids of the real one. */
  private lastChange = 1;
  private toldChange = 1;
  private readonly boards: ((changed: number) => void)[] = [];

  /** Answers every call of the page, which starts with an open session. */
  async install(page: Page): Promise<void> {
    // Only the first time: the page can log out, or change its session.
    await page.addInitScript((token) => {
      if (localStorage.getItem('session-given')) return;
      localStorage.setItem('session-given', 'true');
      localStorage.setItem('teamflow-auth-token', token);
    }, token(0));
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

  addSprint(values: Partial<FakeSprint> = {}): FakeSprint {
    const id = Math.max(0, ...this.sprints.map((s) => s.id)) + 1;
    const sprint: FakeSprint = {
      ...SPRINT,
      id,
      name: `Sprint ${id}`,
      startsOn: null,
      endsOn: null,
      status: 'PLANNED',
      unfinished: [],
      ...values,
    };
    this.sprints.push(sprint);
    return sprint;
  }

  /** As if another person had changed the sprints from another computer. */
  editSprintAsSomeoneElse(id: number, values: Partial<FakeSprint>): void {
    Object.assign(this.sprint(id) ?? {}, values);
    this.changed();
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
      projectId: 1,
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

    if (call === 'GET /auth/options') {
      return route.fulfill({ json: { recovery: this.email.available } });
    }
    if (call.startsWith('POST /auth/recovery')) {
      return this.answerRecovery(route, call, body);
    }
    if (call.startsWith('POST /auth/')) {
      return this.answerEntry(route, call, body);
    }
    const session = request.headers()['authorization']?.replace('Bearer ', '');
    if (session !== token(this.sessionVersion)) {
      return route.fulfill({ status: 401 });
    }
    if (call.includes('/me/email')) {
      return this.answerEmail(route, call, body);
    }
    if (call.includes('/workspaces/:id')) {
      return this.answerWorkspace(route, request.method(), path, body);
    }
    const isCreation = /^POST \/(projects|stories|projects\/:id\/sprints)$/;
    if (this.full && isCreation.test(call)) {
      return route.fulfill({ status: 409, json: { message: this.full } });
    }

    const projectId = Number(path.match(/\/projects\/(\d+)/)?.[1]);
    const sprint = this.sprint(Number(path.match(/\/sprints\/(\d+)/)?.[1]));
    if (call.includes('/sprints/:id')) {
      return sprint
        ? this.answerSprint(route, call, sprint, body)
        : route.fulfill({ status: 404 });
    }

    switch (call) {
      case 'GET /me':
        return route.fulfill({ json: this.me });
      case 'PUT /me/password':
        if (body.currentPassword !== PASSWORD) {
          return route.fulfill({
            status: 400,
            json: { fields: [{ field: 'currentPassword' }] },
          });
        }
        if (body.revokeTokens) this.tokens.splice(0);
        return route.fulfill({ json: { token: token(++this.sessionVersion) } });
      case 'GET /projects':
        return route.fulfill({ json: page(this.projects) });
      case 'POST /projects': {
        const project = { ...body, id: this.projects.length + 1 };
        this.projects.push(project);
        return route.fulfill({ status: 201, json: project });
      }
      case 'PUT /projects/:id': {
        const project = this.projects.find((p) => p.id === projectId);
        return route.fulfill({ json: Object.assign(project ?? {}, body) });
      }
      case 'GET /workspaces':
        return route.fulfill({ json: page([{ id: 1, name: 'Northwind' }]) });
      case 'GET /projects/:id/history':
        return route.fulfill({ json: page([]) });
      case 'GET /projects/:id/sprints':
        await this.listsAllowed;
        return route.fulfill({
          json: page(
            this.sprints
              .filter((s) => s.projectId === projectId)
              .map((s) => this.summary(s))
              .reverse(),
          ),
        });
      case 'POST /projects/:id/sprints':
        return route.fulfill({
          status: 201,
          json: this.addSprint({ ...body, projectId }),
        });
      case 'GET /projects/:id/board':
        await this.listsAllowed;
        return route.fulfill({
          json: this.list(projectId, this.active(projectId)?.id),
        });
      case 'GET /projects/:id/backlog':
        await this.listsAllowed;
        return route.fulfill({ json: this.list(projectId, null) });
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
          json: {
            ...this.context(story.projectId),
            story,
            storySprint: this.sprint(story.sprintId ?? 0) ?? null,
          },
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

  private answerEntry(
    route: Route,
    call: string,
    body: { username: string; password: string; email?: string },
  ): Promise<void> {
    if (call.endsWith('/signup')) {
      if (body.username.toLowerCase() === 'tomas') {
        return route.fulfill({ status: 409 });
      }
      if (body.password === 'password1234') {
        return route.fulfill({
          status: 400,
          json: { fields: [{ field: 'password' }] },
        });
      }
      this.email.pendingEmail = body.email ?? null;
    } else if (body.password !== PASSWORD) {
      return route.fulfill({ status: 401 });
    }
    return route.fulfill({ json: { token: token(this.sessionVersion) } });
  }

  private answerRecovery(
    route: Route,
    call: string,
    body: {
      email: string;
      code: string;
      newPassword: string;
      revokeTokens: boolean;
    },
  ): Promise<void> {
    if (this.wait) return this.askToWait(route);
    if (call === 'POST /auth/recovery') {
      this.recoveries.push(body.email);
      return route.fulfill({ status: 202, json: {} });
    }
    if (body.newPassword === 'password1234') {
      return this.reject(route, 'newPassword');
    }
    // As the real one, it does not tell a wrong code from an unknown email.
    if (body.code !== CODE || body.email !== this.email.email) {
      return this.reject(route, 'code');
    }
    if (body.revokeTokens) this.tokens.splice(0);
    return route.fulfill({ json: { token: token(++this.sessionVersion) } });
  }

  private answerEmail(
    route: Route,
    call: string,
    body: { email: string; currentPassword: string; code: string },
  ): Promise<void> {
    if (call !== 'GET /me/email' && this.wait) return this.askToWait(route);
    switch (call) {
      case 'PUT /me/email':
        if (body.currentPassword !== PASSWORD) {
          return this.reject(route, 'currentPassword');
        }
        if (body.email === this.email.email) return this.reject(route, 'email');
        this.email.pendingEmail = body.email;
        break;
      case 'POST /me/email/code':
        return route.fulfill({ status: 202 });
      case 'POST /me/email/confirm':
        if (body.code !== CODE) return this.reject(route, 'code');
        this.email.email = this.email.pendingEmail;
        this.email.pendingEmail = null;
    }
    return route.fulfill({ json: this.email });
  }

  private reject(route: Route, field: string): Promise<void> {
    return route.fulfill({ status: 400, json: { fields: [{ field }] } });
  }

  private askToWait(route: Route): Promise<void> {
    return route.fulfill({ status: 429, json: { message: this.wait } });
  }

  private async answerWorkspace(
    route: Route,
    method: string,
    path: string,
    body: { username?: string },
  ): Promise<void> {
    if (!path.includes('/members')) {
      return route.fulfill({ json: { id: 1, name: 'Northwind' } });
    }
    if (method === 'GET') {
      await this.listsAllowed;
      return route.fulfill({ json: page(this.members) });
    }
    if (method === 'POST') {
      const name = body.username?.toLowerCase();
      if (this.members.some((m) => m.username === name)) {
        return route.fulfill({ status: 409 });
      }
      if (name !== OUTSIDER.username) return route.fulfill({ status: 404 });
      this.members.push(OUTSIDER);
      return route.fulfill({ status: 201, json: OUTSIDER });
    }
    const id = Number(path.split('/').pop());
    this.members.splice(
      this.members.findIndex((m) => m.id === id),
      1,
    );
    if (id === this.me.id) this.projects.splice(0);
    return route.fulfill({ status: 204 });
  }

  private async answerSprint(
    route: Route,
    call: string,
    sprint: FakeSprint,
    body: Partial<FakeSprint> & { moveTo?: number; proposals?: string },
  ): Promise<void> {
    const stories = this.stories.filter((s) => s.sprintId === sprint.id);
    const waiting = stories.filter((s) => s.proposal);

    switch (call) {
      case 'GET /sprints/:id/stories':
        await this.listsAllowed;
        return route.fulfill({ json: this.list(sprint.projectId, sprint.id) });
      case 'GET /sprints/:id/report':
        return route.fulfill({ json: this.report(sprint) });
      case 'PUT /sprints/:id':
        return route.fulfill({ json: Object.assign(sprint, body) });
      case 'POST /sprints/:id/start':
        if (this.active(sprint.projectId)) {
          return route.fulfill({ status: 409 });
        }
        sprint.status = 'ACTIVE';
        return route.fulfill({ json: sprint });
      case 'POST /sprints/:id/finish':
        if (waiting.length && !body.proposals) {
          return route.fulfill({ status: 409 });
        }
        if (body.proposals === 'DISCARD') {
          waiting.forEach((s) => this.remove(s));
        }
        sprint.unfinished = stories
          .filter((s) => !s.proposal && s.status !== 'DONE')
          .map((s) => ({ ...s }));
        stories
          .filter((s) => s.status !== 'DONE')
          .forEach((s) =>
            Object.assign(
              s,
              body.moveTo
                ? { sprintId: body.moveTo }
                : { sprintId: null, status: 'TODO' },
            ),
          );
        sprint.status = 'CLOSED';
        sprint.finishedAt = '2026-12-28T17:00:00Z';
        return route.fulfill({ json: sprint });
      case 'DELETE /sprints/:id':
        stories.forEach((s) =>
          Object.assign(s, { sprintId: null, status: 'TODO' }),
        );
        this.sprints.splice(this.sprints.indexOf(sprint), 1);
        return route.fulfill({ status: 204 });
      default:
        return route.fulfill({ status: 404 });
    }
  }

  private report(sprint: FakeSprint) {
    const stories = this.counted(sprint);
    const people = this.members.filter((m) =>
      stories.some((s) => s.assigneeId === m.id),
    );
    const isFree = (s: FakeStory) => s.assigneeId === null;
    return {
      sprint,
      project: this.projects.find((p) => p.id === sprint.projectId),
      totals: count(stories),
      byAssignee: [
        ...people.map((assignee) => ({
          assignee,
          totals: count(stories.filter((s) => s.assigneeId === assignee.id)),
        })),
        ...(stories.some(isFree)
          ? [{ assignee: null, totals: count(stories.filter(isFree)) }]
          : []),
      ],
      done: stories.filter((s) => s.status === 'DONE'),
      pending: stories.filter((s) => s.status !== 'DONE'),
    };
  }

  private summary(sprint: FakeSprint) {
    return {
      ...sprint,
      totals: count(this.counted(sprint)),
      proposals: this.stories.filter(
        (s) => s.sprintId === sprint.id && s.proposal,
      ).length,
    };
  }

  /** The stories of a sprint, with what it left unfinished. */
  private counted(sprint: FakeSprint): FakeStory[] {
    const own = this.stories.filter(
      (s) => s.sprintId === sprint.id && !s.proposal,
    );
    return [...own, ...sprint.unfinished];
  }

  private context(projectId: number) {
    const planned = this.sprints.filter(
      (s) => s.projectId === projectId && s.status === 'PLANNED',
    );
    const active = this.active(projectId);
    return {
      project: this.projects.find((p) => p.id === projectId),
      sprint: active ?? null,
      openSprints: active ? [active, ...planned] : planned,
      members: this.members,
    };
  }

  private list(projectId: number, sprintId: number | null | undefined) {
    return {
      ...this.context(projectId),
      lastChange: this.lastChange,
      stories: this.stories.filter(
        (s) => s.projectId === projectId && s.sprintId === sprintId,
      ),
    };
  }

  private active(projectId: number): FakeSprint | undefined {
    return this.sprints.find(
      (s) => s.projectId === projectId && s.status === 'ACTIVE',
    );
  }

  private sprint(id: number): FakeSprint | undefined {
    return this.sprints.find((s) => s.id === id);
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
