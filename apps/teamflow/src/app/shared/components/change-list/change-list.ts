import { Component, computed, input, output } from '@angular/core';
import { COLUMNS } from '../../../core/constants/columns.constant';
import {
  FieldChange,
  StoryChange,
} from '../../../core/models/story-change.model';
import {
  describeAuthor,
  describeChange,
} from '../../../core/utils/describe-change.util';
import { formatDay, formatMoment } from '../../../core/utils/format-date.util';

const FIELDS: Record<FieldChange['field'], { label: string; empty: string }> = {
  title: { label: 'Title', empty: '' },
  description: { label: 'Description', empty: 'No description' },
  assignee: { label: 'Assignee', empty: 'Unassigned' },
  status: { label: 'Column', empty: '' },
  sprint: { label: 'Sprint', empty: 'Backlog' },
  name: { label: 'Name', empty: '' },
  goal: { label: 'Goal', empty: 'No goal' },
  startsOn: { label: 'Starts', empty: 'No date' },
  endsOn: { label: 'Ends', empty: 'No date' },
};

/** Who changed what, the newest first. */
@Component({
  selector: 'app-change-list',
  templateUrl: './change-list.html',
  styleUrl: './change-list.scss',
})
export class ChangeList {
  /** Undefined while they load. */
  readonly changes = input.required<StoryChange[] | undefined>();
  readonly hasFailed = input(false);

  readonly retry = output();
  readonly undo = output<{ batchId: string; program: string }>();

  protected readonly lines = computed(() =>
    this.changes()?.map((change) => ({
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
    })),
  );
}

function show(field: FieldChange['field'], value: string | null): string {
  if (!value) return FIELDS[field].empty;
  if (field === 'startsOn' || field === 'endsOn') return formatDay(value);
  if (field !== 'status') return value;
  return COLUMNS.find((c) => c.status === value)?.label ?? value;
}
