import { testStory } from './testing-story.util';
import { placeStory } from './place-story.util';

const STORIES = [
  testStory({ id: 1, status: 'TODO' }),
  testStory({ id: 2, status: 'DONE' }),
  testStory({ id: 3, status: 'TODO' }),
  testStory({ id: 4, status: 'TODO' }),
];

function columns(stories: typeof STORIES) {
  return (['TODO', 'IN_PROGRESS', 'DONE'] as const).map((status) =>
    stories.filter((s) => s.status === status).map((s) => s.id),
  );
}

describe('placeStory', () => {
  it.each([
    ['first in its column', 4, 'TODO', 0, [[4, 1, 3], [], [2]]],
    ['last in its column', 1, 'TODO', 2, [[3, 4, 1], [], [2]]],
    ['in the middle', 1, 'TODO', 1, [[3, 1, 4], [], [2]]],
    ['in an empty column', 3, 'IN_PROGRESS', 0, [[1, 4], [3], [2]]],
    ['past the end', 1, 'DONE', 9, [[3, 4], [], [2, 1]]],
  ] as const)('puts a story %s', (_, id, status, index, expected) => {
    expect(columns(placeStory(STORIES, id, status, index))).toEqual(expected);
  });

  it('orders a list without columns, where each story keeps its own', () => {
    const placed = placeStory(STORIES, 4, null, 1);
    expect(placed.map((s) => s.id)).toEqual([1, 4, 2, 3]);
    expect(placed[1].status).toBe('TODO');
  });

  it('changes nothing when the story is not there', () => {
    expect(placeStory(STORIES, 99, 'DONE', 0)).toBe(STORIES);
  });
});
