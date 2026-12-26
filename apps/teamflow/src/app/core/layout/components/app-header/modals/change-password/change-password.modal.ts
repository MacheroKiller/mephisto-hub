import { HttpStatusCode } from '@angular/common/http';
import {
  Component,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  form,
  FormField,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import {
  AuthService,
  PasswordChange,
} from '../../../../../services/auth/auth.service';
import { rejectedFields, statusOf } from '../../../../../utils/api-error.util';
import { passwordProblem } from '../../../../../utils/password-problem.util';
import { PasswordField } from '../../../../../../shared/components/password-field/password-field';

const EMPTY: PasswordChange = {
  currentPassword: '',
  newPassword: '',
  revokeTokens: false,
};

/** Nothing of what is written stays once it closes. */
@Component({
  selector: 'app-change-password-modal',
  imports: [FormField, Icon, PasswordField],
  templateUrl: './change-password.modal.html',
  styleUrl: './change-password.modal.scss',
})
export class ChangePasswordModal {
  private readonly authService = inject(AuthService);

  readonly open = model.required<boolean>();
  readonly username = input<string>();
  readonly changed = output<PasswordChange>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly failure = signal<string | null>(null);
  protected readonly draft = signal<PasswordChange>({ ...EMPTY });
  protected readonly passwordForm = form(this.draft, (path) => {
    required(path.currentPassword, { message: 'Enter your current password' });
    validate(path.newPassword, ({ value }) => {
      const message = passwordProblem(value());
      return message ? { kind: 'password', message } : null;
    });
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      untracked(() => {
        this.failure.set(null);
        this.passwordForm().reset({ ...EMPTY });
      });
      if (!this.open()) {
        dialog.close();
        return;
      }
      dialog.showModal();
      // The browser would start at the first control, the close button.
      this.passwordForm.currentPassword().focusBoundControl();
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.passwordForm, {
      action: async () => {
        const change = this.draft();
        try {
          await firstValueFrom(this.authService.changePassword(change));
        } catch (error) {
          return this.explain(error);
        }
        this.open.set(false);
        this.changed.emit(change);
        return undefined;
      },
    });
    this.focusFirstError();
  }

  /** What to change, beside its field, or a message for the whole form. */
  private explain(error: unknown) {
    const fields = rejectedFields(error);
    if (fields.includes('currentPassword')) {
      return {
        kind: 'wrong',
        message: 'That is not your current password',
        fieldTree: this.passwordForm.currentPassword,
      };
    }
    if (fields.includes('newPassword')) {
      return {
        kind: 'common',
        message: 'Too many people use that password. Choose another one.',
        fieldTree: this.passwordForm.newPassword,
      };
    }
    this.failure.set(
      statusOf(error) === HttpStatusCode.TooManyRequests
        ? 'Too many attempts. Wait a minute and try again.'
        : 'Could not change the password. Try again.',
    );
    return undefined;
  }

  private focusFirstError(): void {
    this.passwordForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }
}
