import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SprintSummary } from '../../../../core/models/sprint.model';
import { countStories } from '../../../../core/utils/count-stories.util';
import { formatDays } from '../../../../core/utils/format-date.util';
import { Progress } from '../../../../shared/components/progress/progress';
import { SprintActions } from '../../../../shared/components/sprint-actions/sprint-actions';

/** The active sprint, or a planned one. */
@Component({
  selector: 'app-sprint-card',
  imports: [Progress, RouterLink, SprintActions],
  templateUrl: './sprint-card.html',
  styleUrl: './sprint-card.scss',
})
export class SprintCard {
  readonly sprint = input.required<SprintSummary>();
  readonly projectId = input.required<number>();
  readonly hasActive = input.required<boolean>();
  /** Something of the sprint changed, or it is gone. */
  readonly changed = output();

  protected readonly days = computed(() => formatDays(this.sprint()));
  protected readonly content = computed(() => {
    const { totals, proposals } = this.sprint();
    const stories = countStories(totals.total);
    if (!proposals) return stories;
    return `${stories} · ${proposals === 1 ? '1 proposal' : `${proposals} proposals`}`;
  });
}
