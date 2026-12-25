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
import { COLUMNS } from '../../../../core/constants/columns.constant';
import { Page } from '../../../../core/models/page.model';
import {
  FieldChange,
  StoryChange,
} from '../../../../core/models/story-change.model';
import { Story } from '../../../../core/models/story.model';
import { StoryService } from '../../../../core/services/story/story.service';
import {
  describeAuthor,
  describeChange,
} from '../../../../core/utils/describe-change.util';
import { formatMoment } from '../../../../core/utils/format-date.util';
import { UndoRequestModal } from '../../../../shared/modals/undo-request/undo-request.modal';

const FIELDS: Record<FieldChange['field'], { label: string; empty: string }> = {
  title: { label: 'Title', empty: '' },
  description: { label: 'Description', empty: 'No description' },
  assignee: { label: 'Assignee', empty: 'Unassigned' },
  status: { label: 'Column', empty: '' },
  sprint: { label: 'Sprint', empty: 'Backlog' },
};

/** Who changed a story, the newest first. */
@Component({
  selector: 'app-story-history',
  imports: [UndoRequestModal],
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
  protected readonly changes = computed(() => {
    if (!this.resource.hasValue()) return undefined;
    return this.resource.value().items.map((change) => ({
      id: change.id,
      author: describeAuthor(change),
      program: change.author.program ?? '',
      action: describeChange(change),
      date: formatMoment(change.createdAt),
      undoableBatch: change.canUndo ? change.batchId : null,
      fields: change.fields.map(({ field, from, to }) => ({
        label: FIELDS[field].label,
        from: show(field, from),
        to: show(field, to),
        isLong: field === 'description',
      })),
    }));
  });

  constructor() {
    // Whatever changes the story writes a line here. It does nothing the first
    // time, while it loads.
    effect(() => {
      this.story();
      untracked(() => this.resource.reload());
    });
  }
}

function show(field: FieldChange['field'], value: string | null): string {
  if (field === 'status') {
    return COLUMNS.find((c) => c.status === value)?.label ?? value ?? '';
  }
  return value || FIELDS[field].empty;
}
