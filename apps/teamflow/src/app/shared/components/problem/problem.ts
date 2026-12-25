import { Component, input, output } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';

/** What takes the place of a screen that has nothing to show. */
@Component({
  selector: 'app-problem',
  imports: [Icon],
  template: `<div class="problem" [attr.role]="isError() ? 'alert' : null">
    @if (isError()) {
      <app-icon class="problem__icon" name="error" [size]="32" />
    }
    <h1 class="problem__title">{{ heading() }}</h1>
    <span class="problem__text"><ng-content /></span>
    <ng-content select="[problemAction]" />
    @if (isError()) {
      <button class="tf-button" type="button" (click)="retry.emit()">
        Retry
      </button>
    }
  </div>`,
  styleUrl: './problem.scss',
})
export class Problem {
  readonly heading = input.required<string>();
  /** Something failed, so it can be tried again. */
  readonly isError = input(false);
  readonly retry = output();
}
