import { Story } from '../models/story.model';

/** A story for the tests. */
export function testStory(values: Partial<Story> = {}): Story {
  const id = values.id ?? 1;
  return {
    id,
    projectId: 7,
    ref: id,
    sprintId: 3,
    assigneeId: null,
    title: `Story ${id}`,
    description: null,
    status: 'TODO',
    version: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archivedAt: null,
    proposal: null,
    ...values,
  };
}
