import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { firstError } from '../../../../core/utils/first-error.util';
import { CreatedToken, TokenKind, TokenScope } from '../../models/token.model';
import { TokenService } from '../../services/token/token.service';

const EMPTY_DRAFT = {
  kind: 'PROGRAM' as TokenKind,
  name: '',
  scope: 'READ' as TokenScope,
  // Text, as the value of a select is.
  expiresInDays: '90',
};

/** Closing it keeps what was written; only creating the token clears it. */
@Component({
  selector: 'app-create-token-modal',
  imports: [FormField, Icon],
  templateUrl: './create-token.modal.html',
  styleUrl: './create-token.modal.scss',
})
export class CreateTokenModal {
  private readonly tokenService = inject(TokenService);

  readonly open = model.required<boolean>();
  readonly created = output<CreatedToken>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly failure = signal<string | null>(null);
  protected readonly draft = signal({ ...EMPTY_DRAFT });
  protected readonly tokenForm = form(this.draft, (path) => {
    required(path.name, { message: 'Enter a name' });
    validate(path.name, ({ value }) =>
      value() !== '' && value().trim() === ''
        ? { kind: 'blank', message: 'Enter a name' }
        : null,
    );
    maxLength(path.name, 60, { message: 'Use 60 characters at most' });
  });
  protected readonly isAssistant = computed(
    () => this.draft().kind === 'ASSISTANT',
  );
  protected readonly nameError = computed(() =>
    firstError(this.tokenForm.name()),
  );

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open()) {
        dialog.showModal();
        // The browser would start at the first control, the close button.
        this.tokenForm.kind().focusBoundControl();
      } else {
        dialog.close();
      }
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.tokenForm, {
      onInvalid: () => this.focusName(),
      action: async () => {
        const { kind, name, scope, expiresInDays } = this.draft();
        try {
          const created = await firstValueFrom(
            this.tokenService.create({
              kind,
              name: name.trim(),
              scope,
              expiresInDays: Number(expiresInDays),
            }),
          );
          this.tokenForm().reset({ ...EMPTY_DRAFT });
          this.open.set(false);
          this.created.emit(created);
        } catch (error) {
          const isFull =
            error instanceof HttpErrorResponse &&
            error.status === HttpStatusCode.Conflict;
          this.failure.set(
            isFull
              ? 'You have too many tokens. Revoke one first.'
              : 'Could not create the token. Try again.',
          );
        }
        return undefined;
      },
    });
  }

  private focusName(): void {
    this.tokenForm.name().focusBoundControl();
  }
}
