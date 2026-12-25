import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  output,
} from '@angular/core';
import { Story } from '../../../core/models/story.model';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { focusFirst } from '../../../core/utils/focus-first.util';
import { ProposalCard } from '../proposal-card/proposal-card';
import { StoryRow } from '../story-row/story-row';

/**
 * The backlog or a planned sprint: stories in one single order. What it wraps
 * shows when there are none.
 */
@Component({
  selector: 'app-story-rows',
  imports: [ProposalCard, StoryRow],
  templateUrl: './story-rows.html',
  styleUrl: './story-rows.scss',
})
export class StoryRows {
  private readonly injector = inject(Injector);
  protected readonly list = inject(StoryListService);

  readonly accept = output<Story>();
  readonly discard = output<Story>();

  protected readonly skeletonRows = Array(5);

  protected readonly isBacklog = computed(() => this.list.sprintId() === null);
  protected readonly otherSprints = computed(
    () =>
      this.list
        .data()
        ?.openSprints.filter((s) => s.id !== this.list.sprintId()) ?? [],
  );
  /** What is in a planned sprint already has its time. */
  protected readonly quickSprint = computed(() =>
    this.isBacklog() ? (this.list.data()?.sprint ?? undefined) : undefined,
  );

  /** The row disappears, so the focus goes to the next one. */
  protected onTransfer(story: Story, sprintId: number | null): void {
    const stories = this.stories();
    const index = stories.indexOf(story);
    const next = stories[index + 1] ?? stories[index - 1];
    this.list.transfer(story, sprintId);
    this.focusLater(`story-${next?.id}`, 'screen-title');
  }

  protected onShift(story: Story, step: -1 | 1): void {
    const index = this.stories().indexOf(story);
    this.list.place(story.id, story.status, index + step);
    this.list.save(story);
    this.focusLater(`story-${story.id}`);
  }

  private stories(): Story[] {
    return this.list.data()?.stories ?? [];
  }

  private focusLater(...ids: string[]): void {
    afterNextRender(() => focusFirst(...ids), { injector: this.injector });
  }
}
