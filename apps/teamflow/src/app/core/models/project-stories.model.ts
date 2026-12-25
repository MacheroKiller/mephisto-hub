import { Project } from './project.model';
import { Story } from './story.model';
import { User } from './user.model';

export interface Sprint {
  id: number;
  name: string;
  /** Dates without time, `YYYY-MM-DD`. */
  startsOn: string | null;
  endsOn: string | null;
}

/** The board or the backlog of a project. */
export interface ProjectStories {
  project: Project;
  /** The active sprint, or null. */
  sprint: Sprint | null;
  /** In order. On the board, the order inside their column. */
  stories: Story[];
  members: User[];
  /** The last change of the project that they include. */
  lastChange: number;
}

/** A story with what is needed to change it. */
export interface StoryDetail
  extends Omit<ProjectStories, 'stories' | 'lastChange'> {
  story: Story;
}
