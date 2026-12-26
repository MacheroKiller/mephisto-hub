import { StoryChange } from '../models/story-change.model';

const ACTIONS: Record<StoryChange['type'], string> = {
  EDITED: 'edited',
  CREATED: 'created it',
  PROPOSED: 'proposed it',
  ACCEPTED: 'accepted the proposal',
  DISCARDED: 'discarded the proposal',
  MOVED: 'moved it',
  REORDERED: 'changed its order',
  ARCHIVED: 'archived it',
  RESTORED: 'brought it back',
  UNDONE: 'undid a request',
  SPRINT_CREATED: 'created',
  SPRINT_EDITED: 'edited',
  SPRINT_STARTED: 'started',
  SPRINT_FINISHED: 'finished',
  SPRINT_DELETED: 'deleted',
  PROJECT_CREATED: 'created the project',
  PROJECT_RENAMED: 'renamed the project',
};

/** What was done, to read after its author: `edited the title`. */
export function describeChange(change: StoryChange): string {
  const { type, fields, subject } = change;
  if (type.startsWith('SPRINT_')) return `${ACTIONS[type]} ${subject}`;
  if (type !== 'EDITED') return ACTIONS[type];

  const names = fields.map(({ field }) => field).join(', ');
  return `edited the ${names.replace(/, (\w+)$/, ' and $1')}`;
}

/** `Maya Chen`, or `Claude, for Maya Chen`. */
export function describeAuthor({ author }: StoryChange): string {
  const { program, user } = author;
  return program ? `${program}, for ${user.displayName}` : user.displayName;
}
