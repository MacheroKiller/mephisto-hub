import { maxLength, schema, validate } from '@angular/forms/signals';
import { Story, StoryContent } from './story.model';

/** The text of a story while it is written. Inputs only handle text. */
export interface StoryDraft {
  title: string;
  description: string;
  /** Empty when nobody is assigned. */
  assigneeId: string;
}

export const EMPTY_DRAFT: StoryDraft = {
  title: '',
  description: '',
  assigneeId: '',
};

/** The limits of the backend. */
export const storyDraftSchema = schema<StoryDraft>((path) => {
  validate(path.title, ({ value }) =>
    value().trim() ? null : { kind: 'required', message: 'Write a title' },
  );
  maxLength(path.title, 200);
  maxLength(path.description, 5000);
});

export function toDraft(story: Story): StoryDraft {
  return {
    title: story.title,
    description: story.description ?? '',
    assigneeId: String(story.assigneeId ?? ''),
  };
}

export function toContent(draft: StoryDraft): StoryContent {
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    assigneeId: draft.assigneeId ? Number(draft.assigneeId) : null,
  };
}
