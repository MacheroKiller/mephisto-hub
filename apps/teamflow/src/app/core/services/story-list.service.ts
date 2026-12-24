import { httpResource } from '@angular/common/http';
import { computed, inject, signal } from '@angular/core';
import { firstValueFrom, Observable, tap } from 'rxjs';
import { API } from '../constants/api.constant';
import { Notice } from '../models/notice.model';
import { ProjectStories } from '../models/project-stories.model';
import { Story, StoryContent, StoryStatus } from '../models/story.model';
import { placeStory } from '../utils/place-story.util';
import { ProjectService } from './project.service';
import { StoryService } from './story.service';

export type StoryListView = 'board' | 'backlog';

/**
 * The stories of the current project that a screen shows, and the changes made
 * to them. Each screen provides its own; the story opened over it uses the same
 * one, so what changes there shows here.
 */
export abstract class StoryListService {
  private readonly projectService = inject(ProjectService);
  private readonly storyService = inject(StoryService);

  abstract readonly view: StoryListView;

  /** The stories that share an order with this one. */
  protected abstract siblings(storyId: number): Story[];

  private readonly list = httpResource<ProjectStories>(() => {
    const project = this.projectService.current();
    return project && `${API}/projects/${project.id}/${this.view}`;
  });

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

  // One change at a time, so the server gets them in the order they were made.
  private queue = Promise.resolve();
  private waiting = 0;
  private hasFailed = false;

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

  /** Moves the story on the screen only; `save` tells the server. */
  place(storyId: number, status: StoryStatus, index: number): void {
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
    this.waiting++;
    this.queue = this.queue
      .then(() => firstValueFrom(request()))
      .then(
        () => {
          if (done) this.notice.set({ text: done, isError: false });
        },
        () => {
          this.hasFailed = true;
          this.notice.set({
            text: `Could not move #${story.ref}. It is back where it was.`,
            isError: true,
          });
        },
      )
      .then(() => {
        this.waiting--;
        if (!this.hasFailed || this.waiting > 0) return;
        // Once nothing is pending, show again what the server has.
        this.hasFailed = false;
        this.list.reload();
      });
  }

  private update(change: (stories: Story[]) => Story[]): void {
    // The session may have ended, or the list failed, in the meantime.
    if (!this.list.hasValue()) return;
    this.list.update(
      (list) => list && { ...list, stories: change(list.stories) },
    );
  }
}
