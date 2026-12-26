import { HttpStatusCode } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth/auth.service';
import { EntryOptionsService } from '../../core/services/entry-options/entry-options.service';
import { rejectedFields, statusOf } from '../../core/utils/api-error.util';
import { emailProblem } from '../../core/utils/email-problem.util';
import { firstError } from '../../core/utils/first-error.util';
import { passwordProblem } from '../../core/utils/password-problem.util';
import { EmailField } from '../../shared/components/email-field/email-field';
import { EntryPage } from '../../shared/components/entry-page/entry-page';
import { PasswordField } from '../../shared/components/password-field/password-field';

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/i;

@Component({
  selector: 'app-sign-up',
  imports: [EmailField, EntryPage, FormField, PasswordField, RouterLink],
  templateUrl: './sign-up.screen.html',
  styleUrl: './sign-up.screen.scss',
})
export class SignUpScreen {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly entryOptions = inject(EntryOptionsService);

  /** Unless the server is sure that it cannot: an email never harms. */
  protected readonly asksForEmail = computed(
    () => this.entryOptions.canRecover() !== false,
  );
  protected readonly failure = signal<string | null>(null);

  protected readonly account = signal({
    displayName: '',
    username: '',
    email: '',
    password: '',
  });
  protected readonly accountForm = form(this.account, (path) => {
    validate(path.displayName, ({ value }) =>
      value().trim()
        ? null
        : { kind: 'required', message: 'Enter the name that others will see' },
    );
    maxLength(path.displayName, 60, { message: 'Use 60 characters at most' });
    validate(path.username, ({ value }) =>
      USERNAME.test(value().trim())
        ? null
        : {
            kind: 'username',
            message:
              'Use 3 to 30 letters or digits. Dots, hyphens and underscores can go after the first one.',
          },
    );
    validate(path.email, ({ value }) => {
      const message = this.asksForEmail() ? emailProblem(value()) : null;
      return message ? { kind: 'email', message } : null;
    });
    validate(path.password, ({ value }) => {
      const message = passwordProblem(value());
      return message ? { kind: 'password', message } : null;
    });
  });
  protected readonly nameError = computed(() =>
    firstError(this.accountForm.displayName()),
  );
  protected readonly usernameError = computed(() =>
    firstError(this.accountForm.username()),
  );

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.accountForm, {
      action: async () => {
        const { displayName, username, email, password } = this.account();
        try {
          await firstValueFrom(
            this.authService.signUp({
              displayName: displayName.trim(),
              username: username.trim(),
              password,
              ...(this.asksForEmail() ? { email: email.trim() } : {}),
            }),
          );
        } catch (error) {
          return this.explain(error);
        }
        await this.router.navigateByUrl('/');
        return undefined;
      },
    });
    this.focusFirstError();
  }

  /** What to change, beside its field, or a message for the whole form. */
  private explain(error: unknown) {
    const status = statusOf(error);
    if (status === HttpStatusCode.Conflict) {
      return {
        kind: 'taken',
        message: 'That username is taken. Try another one.',
        fieldTree: this.accountForm.username,
      };
    }
    if (rejectedFields(error).includes('password')) {
      return {
        kind: 'common',
        message: 'Too many people use that password. Choose another one.',
        fieldTree: this.accountForm.password,
      };
    }
    if (rejectedFields(error).includes('email')) {
      return {
        kind: 'email',
        message: 'That email is not valid. Check it.',
        fieldTree: this.accountForm.email,
      };
    }
    this.failure.set(
      status === HttpStatusCode.TooManyRequests
        ? 'Too many new accounts from your network. Try again in an hour.'
        : 'Could not create the account. Try again.',
    );
    return undefined;
  }

  private focusFirstError(): void {
    this.accountForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }
}
