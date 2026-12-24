import { Story, StoryStatus } from '../../../core/models/story.model';

/** The same stories with one of them at `index` of the column `status`. */
export function placeStory(
  stories: Story[],
  storyId: number,
  status: StoryStatus,
  index: number,
): Story[] {
  const story = stories.find((s) => s.id === storyId);
  if (!story) return stories;

  const rest = stories.filter((s) => s.id !== storyId);
  const next: Story | undefined = rest.filter((s) => s.status === status)[
    index
  ];
  const position = next ? rest.indexOf(next) : rest.length;

  return [
    ...rest.slice(0, position),
    { ...story, status },
    ...rest.slice(position),
  ];
}
