import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  submit,
  validate,
} from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { Story } from '../../../../core/models/story.model';
import { User } from '../../../../core/models/user.model';
import { firstError } from '../../../../core/utils/first-error.util';
import { BoardService } from '../../services/board.service';

const EMPTY_STORY = { title: '', description: '', assigneeId: '' };

/** Closing it keeps what was written; only creating the story clears it. */
@Component({
  selector: 'app-create-story-modal',
  imports: [FormField, Icon],
  templateUrl: './create-story.modal.html',
  styleUrl: './create-story.modal.scss',
})
export class CreateStoryModal {
  private readonly board = inject(BoardService);

  readonly open = model.required<boolean>();
  readonly members = input.required<User[]>();
  readonly created = output<Story>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly titleInput =
    viewChild.required<ElementRef<HTMLInputElement>>('titleInput');

  protected readonly failed = signal(false);
  protected readonly draft = signal({ ...EMPTY_STORY });

  // The limits of the backend.
  protected readonly storyForm = form(this.draft, (path) => {
    validate(path.title, ({ value }) =>
      value().trim() ? null : { kind: 'required', message: 'Write a title' },
    );
    maxLength(path.title, 200);
    maxLength(path.description, 5000);
  });

  protected readonly titleError = computed(() =>
    firstError(this.storyForm.title()),
  );

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open()) {
        dialog.showModal();
        // The browser would start at the first control, the close button.
        this.titleInput().nativeElement.focus();
      } else {
        dialog.close();
      }
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failed.set(false);

    await submit(this.storyForm, {
      onInvalid: (field) =>
        field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      action: async () => {
        const { title, description, assigneeId } = this.draft();
        try {
          const story = await firstValueFrom(
            this.board.create({
              title: title.trim(),
              description: description.trim() || null,
              assigneeId: assigneeId ? Number(assigneeId) : null,
            }),
          );
          this.storyForm().reset({ ...EMPTY_STORY });
          this.open.set(false);
          this.created.emit(story);
        } catch {
          this.failed.set(true);
        }
        return undefined;
      },
    });
  }
}
