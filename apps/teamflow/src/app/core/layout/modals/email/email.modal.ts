import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { form, required, submit, validate } from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { CodeField } from '../../../../shared/components/code-field/code-field';
import { EmailField } from '../../../../shared/components/email-field/email-field';
import { PasswordField } from '../../../../shared/components/password-field/password-field';
import { AccountEmail } from '../../../models/account-email.model';
import { EmailService } from '../../../services/email/email.service';
import { rejectedFields, waitMessage } from '../../../utils/api-error.util';
import { emailProblem } from '../../../utils/email-problem.util';
import { readCode } from '../../../utils/read-code.util';

const EMPTY = { email: '', currentPassword: '' };

/** Adds, changes and confirms the email. It opens at what is missing. */
@Component({
  selector: 'app-email-modal',
  imports: [CodeField, EmailField, Icon, PasswordField],
  templateUrl: './email.modal.html',
  styleUrl: './email.modal.scss',
})
export class EmailModal {
  private readonly emailService = inject(EmailService);
  private readonly injector = inject(Injector);

  readonly open = model.required<boolean>();
  readonly email = input.required<AccountEmail>();
  readonly confirmed = output();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly failure = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly isSending = signal(false);
  /** Whoever wrote it wrong changes it instead of waiting for its code. */
  private readonly wantsAnother = signal(false);
  protected readonly isWritingCode = computed(
    () => this.email().pendingEmail !== null && !this.wantsAnother(),
  );

  private readonly draft = signal({ ...EMPTY });
  protected readonly emailForm = form(this.draft, (path) => {
    validate(path.email, ({ value }) => {
      const message = emailProblem(value());
      return message ? { kind: 'email', message } : null;
    });
    required(path.currentPassword, { message: 'Enter your current password' });
  });

  private readonly written = signal({ code: '' });
  protected readonly codeForm = form(this.written, (path) => {
    validate(path.code, ({ value }) =>
      readCode(value())
        ? null
        : { kind: 'code', message: 'Write the 6 digits of the email' },
    );
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (!this.open()) {
        dialog.close();
        return;
      }
      untracked(() => {
        this.wantsAnother.set(false);
        this.start();
      });
      dialog.showModal();
    });
  }

  protected writeAnother(): void {
    this.wantsAnother.set(true);
    this.start();
  }

  protected async onChange(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.emailForm, {
      action: async () => {
        const { email, currentPassword } = this.draft();
        try {
          await firstValueFrom(
            this.emailService.change(email.trim(), currentPassword),
          );
        } catch (error) {
          return this.explain(error);
        }
        this.wantsAnother.set(false);
        this.start();
        return undefined;
      },
    });
    this.emailForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  protected async onConfirm(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);
    this.notice.set(null);

    await submit(this.codeForm, {
      action: async () => {
        const code = readCode(this.written().code) ?? '';
        try {
          await firstValueFrom(this.emailService.confirm(code));
        } catch (error) {
          if (rejectedFields(error).includes('code')) {
            return {
              kind: 'invalid',
              message: 'That code is not valid or has expired',
              fieldTree: this.codeForm.code,
            };
          }
          this.failure.set(
            waitMessage(error) ?? 'Could not check the code. Try again.',
          );
          return undefined;
        }
        this.open.set(false);
        this.confirmed.emit();
        return undefined;
      },
    });
    this.codeForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  protected async onSendAgain(): Promise<void> {
    this.failure.set(null);
    this.notice.set(null);
    this.isSending.set(true);
    try {
      await firstValueFrom(this.emailService.sendAgain());
      this.notice.set(
        'We sent another code. The one from before stops working.',
      );
    } catch (error) {
      this.failure.set(
        waitMessage(error) ?? 'Could not send the code. Try again.',
      );
    } finally {
      this.isSending.set(false);
    }
  }

  /** Nothing of what was written stays, and the first field takes the focus. */
  private start(): void {
    this.failure.set(null);
    this.notice.set(null);
    this.emailForm().reset({ ...EMPTY });
    this.codeForm().reset({ code: '' });
    afterNextRender(
      () =>
        (this.isWritingCode()
          ? this.codeForm.code()
          : this.emailForm.email()
        ).focusBoundControl(),
      { injector: this.injector },
    );
  }

  /** What to change, beside its field, or a message for the whole form. */
  private explain(error: unknown) {
    const fields = rejectedFields(error);
    if (fields.includes('currentPassword')) {
      return {
        kind: 'wrong',
        message: 'That is not your current password',
        fieldTree: this.emailForm.currentPassword,
      };
    }
    if (fields.includes('email')) {
      return {
        kind: 'email',
        message:
          'Write another email: that one is yours already, or not valid.',
        fieldTree: this.emailForm.email,
      };
    }
    this.failure.set(
      waitMessage(error) ?? 'Could not save the email. Try again.',
    );
    return undefined;
  }
}
