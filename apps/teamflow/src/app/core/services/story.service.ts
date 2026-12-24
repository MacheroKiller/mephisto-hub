import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { NewStory, Story, StoryStatus } from '../models/story.model';

const STORIES_ENDPOINT = '/api/stories';

@Service()
export class StoryService {
  private readonly http = inject(HttpClient);

  create(story: NewStory) {
    return this.http.post<Story>(STORIES_ENDPOINT, story);
  }

  /** The story goes right after `afterId`, or first when it is null. */
  move(storyId: number, status: StoryStatus, afterId: number | null) {
    return this.http.patch<Story>(`${STORIES_ENDPOINT}/${storyId}/position`, {
      status,
      afterId,
    });
  }
}
