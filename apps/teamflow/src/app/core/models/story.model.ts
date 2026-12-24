export type StoryStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface Story {
  id: number;
  projectId: number;
  /** The number people see, unique in its project. */
  ref: number;
  /** Null while the story is in the backlog. */
  sprintId: number | null;
  assigneeId: number | null;
  title: string;
  description: string | null;
  status: StoryStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewStory {
  projectId: number;
  sprintId: number | null;
  title: string;
  description: string | null;
  assigneeId: number | null;
}
