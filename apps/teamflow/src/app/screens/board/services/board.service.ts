import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom, tap } from 'rxjs';
import { Board } from '../../../core/models/board.model';
import { NewStory, Story, StoryStatus } from '../../../core/models/story.model';
import { ProjectService } from '../../../core/services/project.service';
import { StoryService } from '../../../core/services/story.service';
import { COLUMNS } from '../constants/columns.constant';
import { Column } from '../models/column.model';
import { placeStory } from '../utils/place-story.util';

/** The board of the current project, and the changes made to it. */
@Service({ autoProvided: false })
export class BoardService {
  private readonly projectService = inject(ProjectService);
  private readonly storyService = inject(StoryService);

  private readonly board = httpResource<Board>(() => {
    const project = this.projectService.current();
    return project && `/api/projects/${project.id}/board`;
  });

  /** Undefined while there is nothing to show. */
  readonly data = computed(() =>
    this.board.hasValue() ? this.board.value() : undefined,
  );

  readonly state = computed(() => {
    const { projects, current } = this.projectService;
    if (projects.error() || this.board.error()) return 'error';
    if (projects.hasValue() && !current()) return 'no-project';
    const board = this.data();
    if (!board) return 'loading';
    return board.sprint ? 'ready' : 'no-sprint';
  });

  readonly columns = computed<Column[]>(() =>
    COLUMNS.map((column) => ({
      ...column,
      stories: (this.data()?.stories ?? []).filter(
        (s) => s.status === column.status,
      ),
    })),
  );

  readonly members = computed(
    () => new Map(this.data()?.members.map((m) => [m.id, m])),
  );

  /** A change the server did not accept. */
  readonly failure = signal<string | null>(null);

  // One change at a time, so the server gets them in the order they were made.
  private queue = Promise.resolve();
  private waiting = 0;

  retry(): void {
    if (this.projectService.projects.error()) {
      this.projectService.projects.reload();
    } else {
      this.board.reload();
    }
  }

  /** Moves the story on the screen only; `save` tells the server. */
  place(storyId: number, status: StoryStatus, index: number): void {
    this.updateStories((stories) =>
      placeStory(stories, storyId, status, index),
    );
  }

  /** Sends the place that the story has now. */
  save(story: Story): void {
    const column = this.columnOf(story.id);
    if (!column) return;

    const index = column.stories.findIndex((s) => s.id === story.id);
    const afterId = column.stories[index - 1]?.id ?? null;

    this.failure.set(null);
    this.waiting++;
    this.queue = this.queue
      .then(() =>
        firstValueFrom(
          this.storyService.move(story.id, column.status, afterId),
        ),
      )
      .then(
        () => undefined,
        () =>
          this.failure.set(
            `Could not move #${story.ref}. It is back where it was.`,
          ),
      )
      .then(() => {
        this.waiting--;
        // Once nothing is pending, show again what the server has.
        if (this.failure() && this.waiting === 0) this.board.reload();
      });
  }

  /** Adds the story to the active sprint, at the end of the first column. */
  create(story: Pick<NewStory, 'title' | 'description' | 'assigneeId'>) {
    const board = this.data();
    if (!board) throw new Error('There is no board to add the story to');

    return this.storyService
      .create({
        ...story,
        projectId: board.project.id,
        sprintId: board.sprint?.id ?? null,
      })
      .pipe(
        tap((created) => {
          // The user may have opened another project while this one was saved.
          if (this.data()?.project.id !== created.projectId) return;
          this.updateStories((stories) => [...stories, created]);
        }),
      );
  }

  columnOf(storyId: number): Column | undefined {
    return this.columns().find((column) =>
      column.stories.some((s) => s.id === storyId),
    );
  }

  private updateStories(change: (stories: Story[]) => Story[]): void {
    // The session may have ended, or the board failed, in the meantime.
    if (!this.board.hasValue()) return;
    this.board.update(
      (board) => board && { ...board, stories: change(board.stories) },
    );
  }
}
