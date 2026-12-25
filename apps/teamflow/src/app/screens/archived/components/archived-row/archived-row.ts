import { Component, computed, input, output } from '@angular/core';
import { Story } from '../../../../core/models/story.model';
import { formatDate } from '../../../../core/utils/format-date.util';

@Component({
  selector: 'app-archived-row',
  template: `<span class="archived-row__ref">#{{ story().ref }}</span>
    <h2 class="archived-row__title">{{ story().title }}</h2>
    <span class="archived-row__date">Archived {{ archivedOn() }}</span>
    <button
      class="tf-button tf-button--quiet"
      type="button"
      [id]="'restore-' + story().id"
      [attr.aria-label]="'Restore story ' + story().ref"
      [disabled]="isRestoring()"
      (click)="restore.emit()"
    >
      {{ isRestoring() ? 'Restoring…' : 'Restore' }}
    </button>`,
  styleUrl: './archived-row.scss',
})
export class ArchivedRow {
  readonly story = input.required<Story>();
  readonly isRestoring = input(false);
  readonly restore = output();

  protected readonly archivedOn = computed(() =>
    formatDate(this.story().archivedAt ?? ''),
  );
}
