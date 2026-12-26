import {
  afterNextRender,
  computed,
  inject,
  Injector,
  Service,
  signal,
} from '@angular/core';
import { Story, StoryStatus } from '../../../../core/models/story.model';
import { focusFirst } from '../../../../core/utils/focus-first.util';
import { BoardService } from '../board/board.service';

interface Grab {
  story: Story;
  /** Where Escape puts it back. */
  status: StoryStatus;
  index: number;
}

/**
 * The three ways of moving a story: dragging it, its menu, and the keyboard
 * (Space picks it up, the arrows move it, Enter drops it, Escape cancels).
 */
@Service({ autoProvided: false })
export class StoryMoverService {
  private readonly board = inject(BoardService);
  private readonly injector = inject(Injector);

  private readonly grab = signal<Grab | null>(null);
  readonly grabbed = computed(() => this.grab()?.story ?? null);

  /** The only column that phones show. */
  readonly shownColumn = signal<StoryStatus>('TODO');
  /** Read aloud by screen readers. */
  readonly announcement = signal('');
  /** Marks for a moment the story that changed place without being dragged. */
  readonly arrivedId = signal<number | null>(null);

  private isMovingFocus = false;

  /** While it is in the hand, what others change waits. */
  onDrag(isDragging: boolean): void {
    this.board.isHeld.set(isDragging);
  }

  drop(story: Story, status: StoryStatus, index: number): void {
    this.arrivedId.set(null);
    this.board.place(story.id, status, index);
    this.board.save(story);
    this.announce(story, 'moved to');
  }

  /** From the menu: to the end of another column. */
  sendTo(story: Story, status: StoryStatus): void {
    this.placeAndFocus(story, status, this.column(status).stories.length);
    this.board.save(story);
    this.announce(story, 'moved to');
  }

  /**
   * From the menu: to a planned sprint, or to the backlog (null). The focus
   * goes to the next story.
   */
  transfer(story: Story, sprintId: number | null): void {
    const { stories } = this.column(this.statusOf(story));
    const index = this.indexOf(story);
    const next = stories[index + 1] ?? stories[index - 1];
    this.board.transfer(story, sprintId);
    afterNextRender(() => focusFirst(`story-${next?.id}`, 'screen-title'), {
      injector: this.injector,
    });
  }

  /** From the menu: one place up or down. */
  shift(story: Story, step: -1 | 1): void {
    const index = this.indexOf(story);
    this.placeAndFocus(story, this.statusOf(story), index + step);
    this.board.save(story);
    this.announce(story, 'moved to');
  }

  onKeydown(event: KeyboardEvent, story: Story): void {
    // The menu button inside the card keeps its own keys.
    if ((event.target as Element).id !== `story-${story.id}`) return;

    const grab = this.grab();
    if (!grab) {
      if (event.key !== ' ') return;
      event.preventDefault();
      const status = this.statusOf(story);
      this.setGrab({ story, status, index: this.indexOf(story) });
      this.announce(story, 'picked up in');
      return;
    }

    const action = this.actionOf(event.key, grab);
    if (!action) return;
    event.preventDefault();
    action();
  }

  /** Leaving the card without dropping it puts it back. */
  onFocusout(): void {
    const grab = this.grab();
    if (grab && !this.isMovingFocus) this.cancel(grab, false);
  }

  private setGrab(grab: Grab | null): void {
    this.grab.set(grab);
    this.board.isHeld.set(grab !== null);
  }

  private actionOf(key: string, grab: Grab): (() => void) | undefined {
    const { story } = grab;
    switch (key) {
      case 'ArrowUp':
        return () => this.carry(story, 0, -1);
      case 'ArrowDown':
        return () => this.carry(story, 0, 1);
      case 'ArrowLeft':
        return () => this.carry(story, -1, 0);
      case 'ArrowRight':
        return () => this.carry(story, 1, 0);
      case ' ':
      case 'Enter':
        return () => this.release(grab);
      case 'Escape':
        return () => this.cancel(grab, true);
      default:
        return undefined;
    }
  }

  private carry(story: Story, columns: number, rows: number): void {
    const all = this.board.columns();
    const from = all.findIndex((c) => c.status === this.statusOf(story));
    const to = all[from + columns];
    const index = this.indexOf(story) + rows;
    // At an edge there is nowhere to go.
    if (!to || index < 0) return;
    if (!columns && index >= to.stories.length) return;

    this.placeAndFocus(story, to.status, index);
    this.shownColumn.set(to.status);
    this.announce(story, 'in');
  }

  private release({ story, status, index }: Grab): void {
    this.setGrab(null);
    this.announce(story, 'dropped in');
    if (this.statusOf(story) !== status || this.indexOf(story) !== index) {
      this.board.save(story);
    }
  }

  private cancel({ story, status, index }: Grab, keepFocus: boolean): void {
    this.setGrab(null);
    if (keepFocus) {
      this.placeAndFocus(story, status, index);
      this.shownColumn.set(status);
    } else {
      this.board.place(story.id, status, index);
    }
    this.announce(story, 'back in');
  }

  /** Changing place recreates the card, so the focus has to follow it. */
  private placeAndFocus(story: Story, status: StoryStatus, index: number) {
    this.isMovingFocus = true;
    this.board.place(story.id, status, index);
    this.arrivedId.set(story.id);

    afterNextRender(
      () => {
        // On phones the story may now be in a column that is not shown.
        focusFirst(`story-${story.id}`, `column-tab-${this.shownColumn()}`);
        this.isMovingFocus = false;
      },
      { injector: this.injector },
    );
  }

  private announce(story: Story, action: string): void {
    const column = this.board.columnOf(story.id);
    if (!column) return;
    const position = this.indexOf(story) + 1;
    this.announcement.set(
      `Story ${story.ref} ${action} ${column.label}, position ${position} of ${column.stories.length}`,
    );
  }

  private column(status: StoryStatus) {
    const column = this.board.columns().find((c) => c.status === status);
    if (!column) throw new Error(`There is no column for ${status}`);
    return column;
  }

  private statusOf(story: Story): StoryStatus {
    return this.board.columnOf(story.id)?.status ?? story.status;
  }

  private indexOf(story: Story): number {
    return this.column(this.statusOf(story)).stories.findIndex(
      (s) => s.id === story.id,
    );
  }
}
