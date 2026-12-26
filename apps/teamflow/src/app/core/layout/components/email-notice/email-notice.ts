import { Component, input, output } from '@angular/core';

/** Reminds, without getting in the way, that an email waits for its code. */
@Component({
  selector: 'app-email-notice',
  template: `<span class="email-notice__text"
      >We sent a code to
      <strong class="email-notice__email">{{ email() }}</strong
      >. Confirm it to be able to recover your password.</span
    >
    <div class="email-notice__actions">
      <button class="tf-text-button" type="button" (click)="confirming.emit()">
        Write the code
      </button>
      <button
        class="tf-text-button"
        type="button"
        [disabled]="isSending()"
        (click)="sendingAgain.emit()"
      >
        Send it again
      </button>
    </div>`,
  styleUrl: './email-notice.scss',
  host: { role: 'region', 'aria-label': 'Confirm your email' },
})
export class EmailNotice {
  readonly email = input.required<string>();
  readonly isSending = input(false);
  readonly confirming = output();
  readonly sendingAgain = output();
}
