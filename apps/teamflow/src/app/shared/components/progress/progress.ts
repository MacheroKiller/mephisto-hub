import { Component, computed, input } from '@angular/core';
import { StoryCounts } from '../../../core/models/sprint.model';

/** How much of a sprint is done and in progress, as a bar and in words. */
@Component({
  selector: 'app-progress',
  template: `<span class="progress__text">{{ text() }}</span>
    <span class="progress__bar" aria-hidden="true">
      <span
        class="progress__part progress__part--done"
        [style.flex-grow]="totals().done"
      ></span>
      <span
        class="progress__part progress__part--started"
        [style.flex-grow]="totals().inProgress"
      ></span>
      <span class="progress__part" [style.flex-grow]="totals().todo"></span>
    </span>`,
  styleUrl: './progress.scss',
})
export class Progress {
  readonly totals = input.required<StoryCounts>();

  protected readonly text = computed(() => {
    const { total, done, inProgress } = this.totals();
    if (!total) return 'No stories yet';
    const text = `${done} of ${total} done`;
    return inProgress ? `${text} · ${inProgress} in progress` : text;
  });
}
