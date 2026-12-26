import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, submit, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth/auth.service';
import {
  conflictMessage,
  rejectedFields,
  waitMessage,
} from '../../core/utils/api-error.util';
import { emailProblem } from '../../core/utils/email-problem.util';
import { passwordProblem } from '../../core/utils/password-problem.util';
import { readCode } from '../../core/utils/read-code.util';
import { CodeField } from '../../shared/components/code-field/code-field';
import { EmailField } from '../../shared/components/email-field/email-field';
import { EntryPage } from '../../shared/components/entry-page/entry-page';
import { PasswordField } from '../../shared/components/password-field/password-field';

/**
 * Nothing here tells whether an email has an account: the server does not say
 * it, and the texts are the same for all of them.
 */
@Component({
  selector: 'app-forgot-password',
  imports: [
    CodeField,
    EmailField,
    EntryPage,
    FormField,
    PasswordField,
    RouterLink,
  ],
  templateUrl: './forgot-password.screen.html',
  styleUrl: './forgot-password.screen.scss',
})
export class ForgotPasswordScreen {
  private readonly authService = inject(AuthService);

  private readonly doneTitle = viewChild<ElementRef<HTMLElement>>('doneTitle');

  protected readonly step = signal<'email' | 'code' | 'done'>('email');
  protected readonly failure = signal<string | null>(null);

  private readonly address = signal({ email: '' });
  protected readonly emailForm = form(this.address, (path) => {
    validate(path.email, ({ value }) => {
      const message = emailProblem(value());
      return message ? { kind: 'email', message } : null;
    });
  });
  private readonly codesSent = signal(0);
  protected readonly sentTo = computed(
    () =>
      `If that email belongs to an account, we sent ${this.codesSent() > 1 ? 'another code' : 'a code'} to ${this.address().email.trim()}. It can take a minute; look in spam too.`,
  );

  protected readonly recovery = signal({
    code: '',
    newPassword: '',
    revokeTokens: false,
  });
  protected readonly recoveryForm = form(this.recovery, (path) => {
    validate(path.code, ({ value }) =>
      readCode(value())
        ? null
        : { kind: 'code', message: 'Write the 6 digits of the email' },
    );
    validate(path.newPassword, ({ value }) => {
      const message = passwordProblem(value());
      return message ? { kind: 'password', message } : null;
    });
  });

  constructor() {
    // Each step replaces the control that had the focus.
    effect(() => {
      if (this.step() === 'done') this.doneTitle()?.nativeElement.focus();
    });
  }

  protected async onAsk(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.emailForm, {
      action: async () => {
        try {
          const email = this.address().email.trim();
          await firstValueFrom(this.authService.askForRecovery(email));
        } catch (error) {
          this.failure.set(
            conflictMessage(error) ??
              waitMessage(error) ??
              'Could not send the code. Try again.',
          );
          return undefined;
        }
        this.codesSent.update((count) => count + 1);
        this.recovery.update((values) => ({ ...values, code: '' }));
        this.step.set('code');
        return undefined;
      },
    });
    this.emailForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  protected async onRecover(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.recoveryForm, {
      action: async () => {
        const { code, newPassword, revokeTokens } = this.recovery();
        try {
          await firstValueFrom(
            this.authService.recover({
              email: this.address().email.trim(),
              code: readCode(code) ?? '',
              newPassword,
              revokeTokens,
            }),
          );
        } catch (error) {
          return this.explain(error);
        }
        this.step.set('done');
        return undefined;
      },
    });
    this.recoveryForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  protected writeAnotherEmail(): void {
    this.failure.set(null);
    this.codesSent.set(0);
    this.emailForm().reset({ email: '' });
    this.step.set('email');
  }

  /** What to change, beside its field, or a message for the whole form. */
  private explain(error: unknown) {
    const fields = rejectedFields(error);
    if (fields.includes('newPassword')) {
      return {
        kind: 'common',
        message: 'Too many people use that password. Choose another one.',
        fieldTree: this.recoveryForm.newPassword,
      };
    }
    if (fields.includes('code')) {
      return {
        kind: 'invalid',
        message: 'That code is not valid or has expired',
        fieldTree: this.recoveryForm.code,
      };
    }
    this.failure.set(
      waitMessage(error) ?? 'Could not change the password. Try again.',
    );
    return undefined;
  }
}
