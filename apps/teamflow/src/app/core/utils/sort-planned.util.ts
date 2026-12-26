import { Sprint } from '../models/sprint.model';

/** The planned sprints in the order they come: by date, and then by age. */
export function sortPlanned<T extends Sprint>(sprints: T[]): T[] {
  // After any date.
  const start = (sprint: Sprint) => sprint.startsOn ?? '9999-12-31';
  return sprints
    .filter((s) => s.status === 'PLANNED')
    .sort((a, b) => start(a).localeCompare(start(b)) || a.id - b.id);
}
