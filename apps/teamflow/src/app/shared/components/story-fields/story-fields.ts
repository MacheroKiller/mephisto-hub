import {
  Component,
  computed,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { StoryDraft } from '../../../core/models/story-draft.model';
import { User } from '../../../core/models/user.model';
import { firstError } from '../../../core/utils/first-error.util';

/** What a person writes in a story, both when creating and editing it. */
@Component({
  selector: 'app-story-fields',
  imports: [FormField, Icon],
  templateUrl: './story-fields.html',
  styleUrl: './story-fields.scss',
})
export class StoryFields {
  readonly fields = input.required<FieldTree<StoryDraft>>();
  readonly members = input.required<User[]>();
  /** Two of them can be on the page at once. */
  readonly idPrefix = input.required<string>();
  readonly descriptionRows = input(4);

  private readonly titleInput =
    viewChild.required<ElementRef<HTMLInputElement>>('titleInput');

  protected readonly titleError = computed(() =>
    firstError(this.fields().title()),
  );

  focus(): void {
    this.titleInput().nativeElement.focus();
  }
}
