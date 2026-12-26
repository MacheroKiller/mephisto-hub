import { Sprint, SprintSummary } from '../models/sprint.model';

/** A sprint for tests: the active one, unless they say something else. */
export function testSprint(values: Partial<Sprint> = {}): Sprint {
  return {
    id: 3,
    name: 'Sprint 1',
    goal: null,
    startsOn: null,
    endsOn: null,
    status: 'ACTIVE',
    finishedAt: null,
    ...values,
  };
}

export function testSummary(
  values: Partial<SprintSummary> = {},
): SprintSummary {
  return {
    ...testSprint(values),
    totals: { total: 0, todo: 0, inProgress: 0, done: 0 },
    proposals: 0,
    ...values,
  };
}
