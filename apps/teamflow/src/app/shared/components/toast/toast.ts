import { Component, input, output } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';

@Component({
  selector: 'app-toast',
  imports: [Icon],
  template: `@if (isError()) {
      <app-icon class="toast__icon" name="error" [size]="20" />
    }
    <ng-content />
    @if (canDismiss()) {
      <button
        class="toast__dismiss tf-icon-button"
        type="button"
        aria-label="Dismiss"
        (click)="dismissed.emit()"
      >
        <app-icon name="close" [size]="20" />
      </button>
    }`,
  styleUrl: './toast.scss',
  host: { '[class.toast--error]': 'isError()' },
})
export class Toast {
  readonly isError = input(false);
  readonly canDismiss = input(false);
  readonly dismissed = output();
}
