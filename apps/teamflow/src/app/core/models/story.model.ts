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
  /** Null unless it waits for a person to accept it. */
  proposal: Proposal | null;
}

/** Who proposes a story. */
export interface Proposal {
  /** The name of the assistant. */
  author: string;
  /** The person whose assistant it is. */
  userId: number;
  /** Shared by all that was proposed in the same request. */
  batchId: string;
}

export type NewStory = StoryContent & Pick<Story, 'projectId' | 'sprintId'>;

/** What a person writes in a story. */
export type StoryContent = Pick<Story, 'title' | 'description' | 'assigneeId'>;
