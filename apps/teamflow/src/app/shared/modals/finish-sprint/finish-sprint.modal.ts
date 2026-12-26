import {
  HttpErrorResponse,
  httpResource,
  HttpStatusCode,
} from '@angular/common/http';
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
import { form, FormField, submit, validate } from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { Page } from '../../../core/models/page.model';
import {
  Sprint,
  SprintEnding,
  SprintSummary,
} from '../../../core/models/sprint.model';
import { SprintService } from '../../../core/services/sprint/sprint.service';
import { countStories } from '../../../core/utils/count-stories.util';
import { firstError } from '../../../core/utils/first-error.util';
import { sortPlanned } from '../../../core/utils/sort-planned.util';

let count = 0;

/** Finishes the active sprint, and asks where what is left of it goes. */
@Component({
  selector: 'app-finish-sprint-modal',
  imports: [FormField, Icon],
  templateUrl: './finish-sprint.modal.html',
  styleUrl: './finish-sprint.modal.scss',
})
export class FinishSprintModal {
  private readonly sprintService = inject(SprintService);

  protected readonly id = `finish-sprint-${count++}`;

  readonly open = model.required<boolean>();
  readonly projectId = input.required<number>();
  readonly sprint = input.required<Sprint>();
  readonly finished = output<Sprint>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Read each time it opens: what the screen shows can be older. */
  protected readonly list = httpResource<Page<SprintSummary>>(() =>
    this.open() ? this.sprintService.listUrl(this.projectId()) : undefined,
  );
  private readonly sprints = computed(() =>
    this.list.hasValue() ? this.list.value().items : [],
  );
  protected readonly summary = computed(() =>
    this.sprints().find((s) => s.id === this.sprint().id),
  );
  /** The next one first. */
  protected readonly planned = computed(() => sortPlanned(this.sprints()));

  private readonly unfinished = computed(() => {
    const totals = this.summary()?.totals;
    return totals ? totals.todo + totals.inProgress : 0;
  });
  protected readonly doneText = computed(() => {
    const done = this.summary()?.totals.done ?? 0;
    if (!done) return 'No story is done yet.';
    return `${countStories(done)} done ${done === 1 ? 'stays' : 'stay'} in it.`;
  });
  protected readonly placeLabel = computed(() => {
    const unfinished = this.unfinished();
    return unfinished
      ? `${countStories(unfinished)} not done ${unfinished === 1 ? 'goes' : 'go'} to`
      : 'What is left goes to';
  });

  protected readonly failure = signal<string | null>(null);
  protected readonly draft = signal({ moveTo: '', proposals: '' });
  protected readonly endingForm = form(this.draft, (path) => {
    validate(path.proposals, ({ value }) =>
      this.summary()?.proposals && !value()
        ? { kind: 'required', message: 'Choose what to do with them' }
        : null,
    );
  });
  protected readonly proposalsError = computed(() =>
    firstError(this.endingForm.proposals()),
  );
  /** What was started stays started, unless nobody will work on it now. */
  protected readonly placeNote = computed(() => {
    if (!this.unfinished()) return null;
    return this.draft().moveTo
      ? 'Each one keeps its column for when that sprint starts.'
      : 'In the backlog they go back to Todo.';
  });
  protected readonly hasLeftovers = computed(
    () => this.unfinished() > 0 || (this.summary()?.proposals ?? 0) > 0,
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
        this.endingForm().reset({ moveTo: '', proposals: '' });
      });
      dialog.showModal();
    });

    // The next sprint is the usual place, if there is one.
    effect(() => {
      const [next] = this.planned();
      if (!next) return;
      untracked(() =>
        this.draft.update((d) => ({
          ...d,
          moveTo: d.moveTo || String(next.id),
        })),
      );
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.endingForm, {
      onInvalid: () => this.endingForm.proposals().focusBoundControl(),
      action: async () => {
        const { moveTo, proposals } = this.draft();
        try {
          const sprint = await firstValueFrom(
            this.sprintService.finish(this.sprint().id, {
              moveTo: moveTo ? Number(moveTo) : null,
              proposals: (proposals || null) as SprintEnding['proposals'],
            }),
          );
          this.open.set(false);
          this.finished.emit(sprint);
        } catch (error) {
          this.onFailure(error);
        }
        return undefined;
      },
    });
  }

  private onFailure(error: unknown): void {
    const hasChanged =
      error instanceof HttpErrorResponse &&
      (error.status === HttpStatusCode.Conflict ||
        error.status === HttpStatusCode.NotFound);
    this.failure.set(
      hasChanged
        ? 'The sprint has just changed. Check it and try again.'
        : 'Could not finish the sprint. Try again.',
    );
    if (hasChanged) this.list.reload();
  }
}
