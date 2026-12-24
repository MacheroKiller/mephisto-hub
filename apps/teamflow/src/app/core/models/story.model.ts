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
  /** Null while it is not archived. */
  archivedAt: string | null;
}

export type NewStory = StoryContent & Pick<Story, 'projectId' | 'sprintId'>;

/** What a person writes in a story. */
export type StoryContent = Pick<Story, 'title' | 'description' | 'assigneeId'>;
