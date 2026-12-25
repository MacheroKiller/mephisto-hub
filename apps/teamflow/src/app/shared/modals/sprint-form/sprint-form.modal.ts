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
  untracked,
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
import { Sprint } from '../../../core/models/sprint.model';
import { SprintService } from '../../../core/services/sprint/sprint.service';
import { conflictMessage } from '../../../core/utils/api-error.util';
import { firstError } from '../../../core/utils/first-error.util';

/** Inputs only handle text: what is empty goes to the server as null. */
const EMPTY_DRAFT = { name: '', goal: '', startsOn: '', endsOn: '' };

// A screen can have one to create and another one for each sprint.
let count = 0;

/** Creates a planned sprint, or edits the one it gets. */
@Component({
  selector: 'app-sprint-form-modal',
  imports: [FormField, Icon],
  templateUrl: './sprint-form.modal.html',
  styleUrl: './sprint-form.modal.scss',
})
export class SprintFormModal {
  private readonly sprintService = inject(SprintService);

  protected readonly id = `sprint-form-${count++}`;

  readonly open = model.required<boolean>();
  readonly projectId = input.required<number>();
  /** The one to edit. Without it, the sprint is new. */
  readonly sprint = input<Sprint>();
  readonly saved = output<Sprint>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly failure = signal<string | null>(null);
  protected readonly draft = signal({ ...EMPTY_DRAFT });
  /** The limits of the backend. */
  protected readonly sprintForm = form(this.draft, (path) => {
    validate(path.name, ({ value }) =>
      value().trim() ? null : { kind: 'required', message: 'Write a name' },
    );
    maxLength(path.name, 120);
    maxLength(path.goal, 500);
    validate(path.endsOn, ({ value, valueOf }) =>
      value() && value() < valueOf(path.startsOn)
        ? { kind: 'order', message: 'It cannot end before it starts' }
        : null,
    );
  });
  protected readonly nameError = computed(() =>
    firstError(this.sprintForm.name()),
  );
  protected readonly endError = computed(() =>
    firstError(this.sprintForm.endsOn()),
  );

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (!this.open()) {
        dialog.close();
        return;
      }
      untracked(() => this.start());
      dialog.showModal();
      // The browser would start at the first control, the close button.
      this.sprintForm.name().focusBoundControl();
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.sprintForm, {
      onInvalid: () => this.focusFirstError(),
      action: async () => {
        const { name, goal, startsOn, endsOn } = this.draft();
        const sprint = this.sprint();
        const content = {
          name: name.trim(),
          goal: goal.trim() || null,
          startsOn: startsOn || null,
          endsOn: endsOn || null,
        };
        try {
          const saved = await firstValueFrom(
            sprint
              ? this.sprintService.edit(sprint.id, content)
              : this.sprintService.create(this.projectId(), content),
          );
          this.open.set(false);
          this.saved.emit(saved);
        } catch (error) {
          this.failure.set(describe(error, sprint !== undefined));
        }
        return undefined;
      },
    });
  }

  private start(): void {
    const { name, goal, startsOn, endsOn } = this.sprint() ?? EMPTY_DRAFT;
    this.failure.set(null);
    this.sprintForm().reset({
      name,
      goal: goal ?? '',
      startsOn: startsOn ?? '',
      endsOn: endsOn ?? '',
    });
  }

  private focusFirstError(): void {
    const { name, endsOn } = this.sprintForm;
    (name().valid() ? endsOn() : name()).focusBoundControl();
  }
}

function describe(error: unknown, isEdit: boolean): string {
  const conflict = conflictMessage(error);
  if (!conflict) return 'Could not save the sprint. Try again.';
  return isEdit
    ? 'Somebody finished this sprint, so it cannot change.'
    : conflict;
}
