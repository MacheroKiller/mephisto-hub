import { User } from './user.model';

export type ChangeType =
  | 'CREATED'
  | 'PROPOSED'
  | 'ACCEPTED'
  | 'DISCARDED'
  | 'EDITED'
  | 'MOVED'
  | 'REORDERED'
  | 'ARCHIVED'
  | 'RESTORED'
  | 'UNDONE';

export interface FieldChange {
  field: 'title' | 'description' | 'assignee' | 'status' | 'sprint';
  /** Null when it was empty. People and sprints come by their name. */
  from: string | null;
  to: string | null;
}

/** One line of the history of a story. */
export interface StoryChange {
  id: number;
  type: ChangeType;
  author: {
    user: User;
    /** The program of that person that did it. Null from the web. */
    program: string | null;
    kind: 'PROGRAM' | 'ASSISTANT' | null;
  };
  createdAt: string;
  fields: FieldChange[];
  /** Shared by all that one request of a program did. */
  batchId: string | null;
  canUndo: boolean;
}

/** What stayed after undoing a request, because somebody changed it later. */
export interface KeptStory {
  id: number;
  ref: number;
  title: string;
  changes: StoryChange[];
}

export interface UndoResult {
  /** How many stories went back. */
  undone: number;
  kept: KeptStory[];
}
