import { httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { Page } from '../../../../core/models/page.model';
import { StoryChange } from '../../../../core/models/story-change.model';
import { Story } from '../../../../core/models/story.model';
import { StoryService } from '../../../../core/services/story/story.service';
import { ChangeList } from '../../../../shared/components/change-list/change-list';
import { UndoRequestModal } from '../../../../shared/modals/undo-request/undo-request.modal';

/** Who changed a story, the newest first. */
@Component({
  selector: 'app-story-history',
  imports: [ChangeList, UndoRequestModal],
  templateUrl: './story-history.html',
  styleUrl: './story-history.scss',
})
export class StoryHistory {
  private readonly storyService = inject(StoryService);

  readonly story = input.required<Story>();

  protected readonly undoModal = viewChild.required(UndoRequestModal);

  private readonly storyId = computed(() => this.story().id);
  protected readonly resource = httpResource<Page<StoryChange>>(
    // The largest page: older changes are only in the API.
    () => `${this.storyService.detailUrl(this.storyId())}/history?size=100`,
  );
  protected readonly changes = computed(() =>
    this.resource.hasValue() ? this.resource.value().items : undefined,
  );

  constructor() {
    // Whatever changes the story writes a line here. It does nothing the first
    // time, while it loads.
    effect(() => {
      this.story();
      untracked(() => this.resource.reload());
    });
  }
}
