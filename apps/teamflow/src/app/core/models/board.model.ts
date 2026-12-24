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

export interface Board {
  project: Project;
  /** Null when no sprint is active. */
  sprint: Sprint | null;
  /** In the order of their column. */
  stories: Story[];
  members: User[];
}
