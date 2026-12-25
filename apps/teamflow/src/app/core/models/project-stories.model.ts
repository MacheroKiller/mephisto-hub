import { Project } from './project.model';
import { Sprint } from './sprint.model';
import { Story } from './story.model';
import { User } from './user.model';

/** The board or the backlog of a project, or one of its sprints. */
export interface ProjectStories {
  project: Project;
  /** The active sprint, or null. */
  sprint: Sprint | null;
  /** Where a story can go: the active sprint first, and the planned ones. */
  openSprints: Sprint[];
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
  /** The one that has the story. When it is closed, the story cannot change. */
  storySprint: Sprint | null;
}
