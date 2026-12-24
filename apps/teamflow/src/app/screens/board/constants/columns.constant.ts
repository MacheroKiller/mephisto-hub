import { StoryStatus } from '../../../core/models/story.model';

/** The columns, from left to right. */
export const COLUMNS: readonly { status: StoryStatus; label: string }[] = [
  { status: 'TODO', label: 'Todo' },
  { status: 'IN_PROGRESS', label: 'In progress' },
  { status: 'DONE', label: 'Done' },
];
