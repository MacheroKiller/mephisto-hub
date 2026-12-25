import { Story, StoryStatus } from '../models/story.model';

/**
 * The same stories with one of them at `index` of the column `status`. When it
 * is null, of the whole list, and the story keeps its column.
 */
export function placeStory(
  stories: Story[],
  storyId: number,
  status: StoryStatus | null,
  index: number,
): Story[] {
  const story = stories.find((s) => s.id === storyId);
  if (!story) return stories;

  const rest = stories.filter((s) => s.id !== storyId);
  const next: Story | undefined = rest.filter(
    (s) => status === null || s.status === status,
  )[index];
  const position = next ? rest.indexOf(next) : rest.length;

  return [
    ...rest.slice(0, position),
    { ...story, status: status ?? story.status },
    ...rest.slice(position),
  ];
}
