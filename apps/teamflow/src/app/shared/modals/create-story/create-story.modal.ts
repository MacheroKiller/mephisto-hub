import {
  Component,
  effect,
  ElementRef,
  inject,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { apply, form, FormField, submit } from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import {
  EMPTY_DRAFT,
  storyDraftSchema,
  toContent,
} from '../../../core/models/story-draft.model';
import { Story } from '../../../core/models/story.model';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { conflictMessage } from '../../../core/utils/api-error.util';
import { StoryFields } from '../../components/story-fields/story-fields';

/** Closing it keeps what was written; only creating the story clears it. */
@Component({
  selector: 'app-create-story-modal',
  imports: [FormField, Icon, StoryFields],
  templateUrl: './create-story.modal.html',
})
export class CreateStoryModal {
  protected readonly list = inject(StoryListService);

  readonly open = model.required<boolean>();
  readonly created = output<Story>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly fields = viewChild.required(StoryFields);

  protected readonly failure = signal<string | null>(null);
  protected readonly draft = signal({
    story: { ...EMPTY_DRAFT },
    /** The id of a sprint. Empty is the backlog. */
    place: '',
  });
  protected readonly storyForm = form(this.draft, (path) => {
    apply(path.story, storyDraftSchema);
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open()) {
        untracked(() => this.suggestPlace());
        dialog.showModal();
        // The browser would start at the first control, the close button.
        this.fields().focus();
      } else {
        dialog.close();
      }
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.storyForm, {
      onInvalid: () => this.fields().focus(),
      action: async () => {
        const { story, place } = this.draft();
        try {
          const created = await firstValueFrom(
            this.list.create(toContent(story), place ? Number(place) : null),
          );
          this.storyForm().reset({ story: { ...EMPTY_DRAFT }, place });
          this.open.set(false);
          this.created.emit(created);
        } catch (error) {
          this.failure.set(
            conflictMessage(error) ?? 'Could not create the story. Try again.',
          );
        }
        return undefined;
      },
    });
  }

  /** The list it was opened from. A board without a sprint has no room. */
  private suggestPlace(): void {
    const place = String(this.list.sprintId() ?? '');
    this.draft.update((draft) => ({ ...draft, place }));
  }
}
