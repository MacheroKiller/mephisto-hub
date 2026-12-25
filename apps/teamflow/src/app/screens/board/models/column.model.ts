import { Story, StoryStatus } from '../../../core/models/story.model';

export interface Column {
  status: StoryStatus;
  label: string;
  stories: Story[];
  /** Without the proposals. */
  count: number;
}
