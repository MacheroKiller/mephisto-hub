import { StoryChange } from '../models/story-change.model';

const ACTIONS: Record<Exclude<StoryChange['type'], 'EDITED'>, string> = {
  CREATED: 'created it',
  PROPOSED: 'proposed it',
  ACCEPTED: 'accepted the proposal',
  DISCARDED: 'discarded the proposal',
  MOVED: 'moved it',
  REORDERED: 'changed its order',
  ARCHIVED: 'archived it',
  RESTORED: 'brought it back',
  UNDONE: 'undid a request',
};

/** What was done, to read after its author: `edited the title`. */
export function describeChange({ type, fields }: StoryChange): string {
  if (type !== 'EDITED') return ACTIONS[type];
  const names = fields.map(({ field }) => field).join(', ');
  return `edited the ${names.replace(/, (\w+)$/, ' and $1')}`;
}

/** `Maya Chen`, or `Claude, for Maya Chen`. */
export function describeAuthor({ author }: StoryChange): string {
  const { program, user } = author;
  return program ? `${program}, for ${user.displayName}` : user.displayName;
}
