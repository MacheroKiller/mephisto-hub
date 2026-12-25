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
  | 'UNDONE'
  | 'SPRINT_CREATED'
  | 'SPRINT_EDITED'
  | 'SPRINT_STARTED'
  | 'SPRINT_FINISHED'
  | 'SPRINT_DELETED'
  | 'PROJECT_CREATED'
  | 'PROJECT_RENAMED';

export interface FieldChange {
  field:
    | 'title'
    | 'description'
    | 'assignee'
    | 'status'
    | 'sprint'
    // Of a sprint or a project.
    | 'name'
    | 'goal'
    | 'startsOn'
    | 'endsOn';
  /** Null when it was empty. People and sprints come by their name. */
  from: string | null;
  to: string | null;
}

/** One line of the history of a story, or of a project and its sprints. */
export interface StoryChange {
  id: number;
  type: ChangeType;
  /** The sprint or the project that changed. Null when it is a story. */
  subject: string | null;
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

/**
 * What stayed after undoing a request, because somebody changed it later or,
 * without changes, because its sprint is finished.
 */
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
