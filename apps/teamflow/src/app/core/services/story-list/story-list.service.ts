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
import { Notice } from '../../models/notice.model';
import { ProjectStories } from '../../models/project-stories.model';
import { Story, StoryContent, StoryStatus } from '../../models/story.model';
import { focusFirst } from '../../utils/focus-first.util';
import { placeStory } from '../../utils/place-story.util';
import { LiveChange, LiveService } from '../live/live.service';
import { ProjectService } from '../project/project.service';
import { StoryService } from '../story/story.service';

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

  /** Where its screen is. */
  abstract homeUrl(): string;

  /** Where the server has it. Undefined while there is nothing to read. */
  protected abstract listUrl(projectId: number): string | undefined;

  /**
   * The sprint whose stories it lists: null is the backlog, and undefined, a
   * board without a sprint.
   */
  abstract sprintId(): number | null | undefined;

  /** The stories that share an order with this one. */
  protected abstract siblings(storyId: number): Story[];

  private readonly projectId = computed(
    () => this.projectService.current()?.id,
  );
  private readonly url = computed(() => {
    const id = this.projectId();
    return id && this.listUrl(id);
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
      let isConnected = false;
      onCleanup(
        this.liveService.follow(projectId, (change) => {
          // Anything may have changed, also the projects and the people. The
          // first one only says that it is connected.
          if (change.storyId === null && isConnected) {
            this.projectService.refresh();
            this.refresh();
          }
          isConnected = true;
          this.newestChange.update((id) => Math.max(id, change.id));
          this.liveChanges.next(change);
        }),
      );
    });
    effect(() => {
      if (this.shouldRead()) untracked(() => this.read());
    });
  }

  storyUrl(storyId: number): string {
    return `${this.homeUrl().replace(/\/$/, '')}/stories/${storyId}`;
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

  /**
   * Moves the story on the screen only; `save` tells the server. A list without
   * columns has no `status` to give.
   */
  place(storyId: number, status: StoryStatus | null, index: number): void {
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

  /** Takes the story to another sprint, or to the backlog (null). */
  transfer(story: Story, sprintId: number | null): void {
    this.remove(story.id);
    this.send(
      story,
      () => this.storyService.place(story.id, sprintId, 'TODO'),
      `#${story.ref} is now in ${this.placeName(sprintId)}`,
    );
  }

  /** Adds the story at the end of a sprint, or of the backlog (null). */
  create(content: StoryContent, sprintId: number | null): Observable<Story> {
    const projectId = this.data()?.project.id;
    if (!projectId) throw new Error('There is no project to add the story to');

    return this.storyService.create({ ...content, projectId, sprintId }).pipe(
      tap((story) => {
        this.apply(story);
        if (sprintId === this.sprintId()) return;
        this.notice.set({
          text: `#${story.ref} was created in ${this.placeName(sprintId)}`,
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

    if (story.sprintId !== this.sprintId()) {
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

  private placeName(sprintId: number | null): string {
    const sprint = this.data()?.openSprints.find((s) => s.id === sprintId);
    return sprint?.name ?? 'the backlog';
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
