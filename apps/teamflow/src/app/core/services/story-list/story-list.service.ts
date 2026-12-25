import { HttpClient, httpResource } from '@angular/common/http';
import {
  afterNextRender,
  computed,
  effect,
  inject,
  Injector,
  signal,
  untracked,
} from '@angular/core';
import { firstValueFrom, Observable, Subject, tap } from 'rxjs';
import { API } from '../../constants/api.constant';
import { Notice } from '../../models/notice.model';
import { ProjectStories } from '../../models/project-stories.model';
import { Story, StoryContent, StoryStatus } from '../../models/story.model';
import { focusFirst } from '../../utils/focus-first.util';
import { placeStory } from '../../utils/place-story.util';
import { LiveChange, LiveService } from '../live/live.service';
import { ProjectService } from '../project/project.service';
import { StoryService } from '../story/story.service';

export type StoryListView = 'board' | 'backlog';

const READ_AGAIN_MS = 5_000;

/**
 * The stories of the current project that a screen shows, and the changes made
 * to them. Each screen provides its own; the story opened over it uses the same
 * one, so what changes there shows here.
 *
 * It also shows what others change: when the server tells that something is
 * newer, it reads the list again, but never while the user moves a story.
 */
export abstract class StoryListService {
  private readonly injector = inject(Injector);
  private readonly http = inject(HttpClient);
  private readonly liveService = inject(LiveService);
  private readonly projectService = inject(ProjectService);
  private readonly storyService = inject(StoryService);

  abstract readonly view: StoryListView;

  /** The stories that share an order with this one. */
  protected abstract siblings(storyId: number): Story[];

  private readonly projectId = computed(
    () => this.projectService.current()?.id,
  );
  private readonly url = computed(() => {
    const id = this.projectId();
    return id && `${API}/projects/${id}/${this.view}`;
  });
  private readonly list = httpResource<ProjectStories>(
    () => this.url() || undefined,
  );

  /** Undefined while there is nothing to show. */
  readonly data = computed(() =>
    this.list.hasValue() ? this.list.value() : undefined,
  );

  readonly state = computed(() => {
    const { projects, current } = this.projectService;
    if (projects.error() || this.list.error()) return 'error';
    if (projects.hasValue() && !current()) return 'no-project';
    return this.data() ? 'ready' : 'loading';
  });

  readonly members = computed(
    () => new Map(this.data()?.members.map((m) => [m.id, m])),
  );

  /** The last thing worth telling that the list itself does not show. */
  readonly notice = signal<Notice | null>(null);

  /** What others change, as the server tells it. */
  readonly liveChanges = new Subject<LiveChange>();
  /** The stories that have just come in, and their turn to appear. */
  readonly arrivals = signal<ReadonlyMap<number, number>>(new Map());
  /** True while the user has a story in the hand. */
  readonly isHeld = signal(false);

  // One change at a time, so the server gets them in the order they were made.
  private queue = Promise.resolve();
  private readonly waiting = signal(0);

  private readonly newestChange = signal(0);
  private readonly mustRead = signal(false);
  private readonly isReading = signal(false);
  /** Grows with each change made here: a list read before it is already old. */
  private revision = 0;

  private readonly shouldRead = computed(() => {
    const data = this.data();
    const isOld =
      this.mustRead() || this.newestChange() > (data?.lastChange ?? Infinity);
    const isBusy = this.isHeld() || this.waiting() > 0 || this.isReading();
    return data !== undefined && isOld && !isBusy;
  });

  constructor() {
    effect((onCleanup) => {
      const projectId = this.projectId();
      if (!projectId) return;
      this.newestChange.set(0);
      onCleanup(
        this.liveService.follow(projectId, (change) => {
          this.newestChange.update((id) => Math.max(id, change.id));
          this.liveChanges.next(change);
        }),
      );
    });
    effect(() => {
      if (this.shouldRead()) untracked(() => this.read());
    });
  }

  homeUrl(): string {
    return this.view === 'board' ? '/' : '/backlog';
  }

  storyUrl(storyId: number): string {
    const home = this.view === 'board' ? '' : '/backlog';
    return `${home}/stories/${storyId}`;
  }

  retry(): void {
    if (this.projectService.projects.error()) {
      this.projectService.projects.reload();
    } else {
      this.list.reload();
    }
  }

  /** Reads the list again as soon as no change is on its way. */
  refresh(): void {
    this.mustRead.set(true);
  }

  /** Moves the story on the screen only; `save` tells the server. */
  place(storyId: number, status: StoryStatus, index: number): void {
    // A card that goes to another column is new there, and would arrive again.
    this.arrivals.set(new Map());
    this.update((stories) => placeStory(stories, storyId, status, index));
  }

  /** Sends the place that the story has now. */
  save(story: Story): void {
    const siblings = this.siblings(story.id);
    const index = siblings.findIndex((s) => s.id === story.id);
    if (index < 0) return;

    const afterId = siblings[index - 1]?.id ?? null;
    this.send(story, () =>
      this.storyService.move(story.id, siblings[index].status, afterId),
    );
  }

  /** Takes the story to the other list: from the board to the backlog or back. */
  transfer(story: Story): void {
    const sprint = this.view === 'board' ? null : this.data()?.sprint;
    if (sprint === undefined) return;

    this.remove(story.id);
    this.send(
      story,
      () => this.storyService.place(story.id, sprint?.id ?? null, 'TODO'),
      `#${story.ref} is now in ${sprint?.name ?? 'the backlog'}`,
    );
  }

  /** Adds the story at the end of the active sprint or of the backlog. */
  create(content: StoryContent, view: StoryListView): Observable<Story> {
    const data = this.data();
    if (!data) throw new Error('There is no project to add the story to');
    const sprint = view === 'board' ? data.sprint : null;

    return this.storyService
      .create({
        ...content,
        projectId: data.project.id,
        sprintId: sprint?.id ?? null,
      })
      .pipe(
        tap((story) => {
          this.apply(story);
          if (view === this.view) return;
          const place = sprint?.name ?? 'the backlog';
          this.notice.set({
            text: `#${story.ref} was created in ${place}`,
            isError: false,
          });
        }),
      );
  }

  /** Shows a story that the server has just saved, wherever it belongs now. */
  apply(story: Story): void {
    const data = this.data();
    // The user may have opened another project while it was saved.
    if (!data || data.project.id !== story.projectId) return;

    const listSprintId = this.view === 'board' ? data.sprint?.id : null;
    if (story.sprintId !== listSprintId) {
      this.remove(story.id);
      return;
    }

    this.update((stories) => {
      const isInPlace = stories.some(
        (s) => s.id === story.id && s.status === story.status,
      );
      return isInPlace
        ? stories.map((s) => (s.id === story.id ? story : s))
        : [...stories.filter((s) => s.id !== story.id), story];
    });
  }

  remove(storyId: number): void {
    this.update((stories) => stories.filter((s) => s.id !== storyId));
  }

  private send(
    story: Story,
    request: () => Observable<Story>,
    done?: string,
  ): void {
    this.notice.set(null);
    this.waiting.update((count) => count + 1);
    this.queue = this.queue
      .then(() => firstValueFrom(request()))
      .then(
        () => {
          if (done) this.notice.set({ text: done, isError: false });
        },
        () => {
          // Once nothing is pending, show again what the server has.
          this.refresh();
          this.notice.set({
            text: `Could not move #${story.ref}. It is back where it was.`,
            isError: true,
          });
        },
      )
      .then(() => this.waiting.update((count) => count - 1));
  }

  private async read(): Promise<void> {
    const url = this.url();
    if (!url) return;
    const { revision } = this;
    this.isReading.set(true);
    try {
      const next = await firstValueFrom(this.http.get<ProjectStories>(url));
      // The user moved something, or opened another project, in the meantime.
      const isLate =
        this.isHeld() || this.waiting() > 0 || revision !== this.revision;
      if (isLate || url !== this.url()) return;
      this.mustRead.set(false);
      this.show(next);
    } catch {
      await new Promise((done) => setTimeout(done, READ_AGAIN_MS));
    } finally {
      this.isReading.set(false);
    }
  }

  private show(next: ProjectStories): void {
    if (!this.list.hasValue()) return;
    const before = new Map(
      this.data()?.stories.map(({ id, status }) => [id, status]),
    );
    const isNew = (s: Story) => before.get(s.id) !== s.status;
    this.arrivals.set(
      new Map(next.stories.filter(isNew).map((s, turn) => [s.id, turn])),
    );
    const focused = document.activeElement?.id;
    this.list.set(next);
    if (!focused?.startsWith('story-')) return;
    // A card that changes place loses the focus.
    afterNextRender(() => focusFirst(focused, 'screen-title'), {
      injector: this.injector,
    });
  }

  private update(change: (stories: Story[]) => Story[]): void {
    // The session may have ended, or the list failed, in the meantime.
    if (!this.list.hasValue()) return;
    this.revision++;
    this.list.update(
      (list) => list && { ...list, stories: change(list.stories) },
    );
  }
}
