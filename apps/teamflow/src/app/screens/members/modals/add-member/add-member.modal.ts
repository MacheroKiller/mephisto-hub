import { HttpStatusCode } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { form, FormField, submit, validate } from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { statusOf } from '../../../../core/utils/api-error.util';
import { firstError } from '../../../../core/utils/first-error.util';
import { Member } from '../../models/member.model';
import { MemberService } from '../../services/member/member.service';

@Component({
  selector: 'app-add-member-modal',
  imports: [FormField, Icon],
  templateUrl: './add-member.modal.html',
  styleUrl: './add-member.modal.scss',
})
export class AddMemberModal {
  private readonly memberService = inject(MemberService);

  readonly open = model.required<boolean>();
  readonly added = output<Member>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly failure = signal<string | null>(null);
  protected readonly draft = signal({ username: '' });
  protected readonly memberForm = form(this.draft, (path) => {
    validate(path.username, ({ value }) =>
      value().trim()
        ? null
        : { kind: 'required', message: 'Enter their username' },
    );
  });
  protected readonly usernameError = computed(() =>
    firstError(this.memberForm.username()),
  );

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (!this.open()) {
        dialog.close();
        return;
      }
      untracked(() => {
        this.failure.set(null);
        this.memberForm().reset({ username: '' });
      });
      dialog.showModal();
      // The browser would start at the first control, the close button.
      this.memberForm.username().focusBoundControl();
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.memberForm, {
      onInvalid: () => this.memberForm.username().focusBoundControl(),
      action: async () => {
        const username = this.draft().username.trim();
        try {
          const member = await firstValueFrom(this.memberService.add(username));
          this.open.set(false);
          this.added.emit(member);
        } catch (error) {
          return this.explain(error, username);
        }
        return undefined;
      },
    });
  }

  private explain(error: unknown, username: string) {
    const message = {
      [HttpStatusCode.NotFound]: `Nobody has the username ${username}`,
      [HttpStatusCode.Conflict]: `${username} is already a member`,
    }[statusOf(error)];
    if (message) {
      this.memberForm.username().focusBoundControl();
      return { kind: 'rejected', message, fieldTree: this.memberForm.username };
    }
    this.failure.set('Could not add them. Try again.');
    return undefined;
  }
}
