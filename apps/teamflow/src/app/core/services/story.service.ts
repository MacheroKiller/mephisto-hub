import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Story, StoryStatus } from '../models/story.model';

@Service()
export class StoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/stories';

  /** Call it from an injection context: the request lives as long as its owner. */
  storiesOf(projectId: number) {
    return httpResource<Story[]>(() => ({
      url: this.baseUrl,
      params: { projectId },
    }));
  }

  updateStatus(storyId: number, status: StoryStatus) {
    return this.http.patch<Story>(`${this.baseUrl}/${storyId}/status`, {
      status,
    });
  }
}
