import { Project } from './project.model';
import { StoryStatus } from './story.model';
import { User } from './user.model';

export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'CLOSED';

export interface Sprint {
  id: number;
  name: string;
  goal: string | null;
  /** Dates without time, `YYYY-MM-DD`. */
  startsOn: string | null;
  endsOn: string | null;
  status: SprintStatus;
  /** Null until it is closed. */
  finishedAt: string | null;
}

/** What a person writes in a sprint. */
export type SprintContent = Pick<
  Sprint,
  'name' | 'goal' | 'startsOn' | 'endsOn'
>;

export interface StoryCounts {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
}

/** A sprint of a list, with how much it holds. */
export interface SprintSummary extends Sprint {
  /** Of a closed sprint, also the stories that it left unfinished. */
  totals: StoryCounts;
  /** They wait for a person, so `totals` leaves them out. */
  proposals: number;
}

/** What happens to what a sprint does not finish. */
export interface SprintEnding {
  /** A planned sprint, or the backlog when it is null. */
  moveTo: number | null;
  /** Null when there are no proposals waiting. */
  proposals: 'KEEP' | 'DISCARD' | null;
}

/** A story as a report shows it. */
export interface ReportStory {
  id: number;
  ref: number;
  title: string;
  status: StoryStatus;
  assigneeId: number | null;
}

/** How a sprint is going, or how a closed one ended. */
export interface SprintReport {
  sprint: Sprint;
  project: Project;
  totals: StoryCounts;
  /** By name. The stories that nobody has, last and without assignee. */
  byAssignee: { assignee: User | null; totals: StoryCounts }[];
  done: ReportStory[];
  /** Of a closed sprint, what it left unfinished, as it was then. */
  pending: ReportStory[];
}
