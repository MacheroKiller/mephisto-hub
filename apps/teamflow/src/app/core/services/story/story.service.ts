import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API } from '../../constants/api.constant';
import { UndoResult } from '../../models/story-change.model';
import { StoryDetail } from '../../models/project-stories.model';
import {
  NewStory,
  Story,
  StoryContent,
  StoryStatus,
} from '../../models/story.model';

const STORIES_ENDPOINT = `${API}/stories`;

@Service()
export class StoryService {
  private readonly http = inject(HttpClient);

  detailUrl(storyId: number | string): string {
    return `${STORIES_ENDPOINT}/${storyId}`;
  }

  detail(storyId: number) {
    return this.http.get<StoryDetail>(this.detailUrl(storyId));
  }

  create(story: NewStory) {
    return this.http.post<Story>(STORIES_ENDPOINT, story);
  }

  /** Answers 409 when the story no longer has the `version` that was read. */
  edit(storyId: number, version: number, content: StoryContent) {
    return this.http.put<Story>(this.detailUrl(storyId), {
      ...content,
      version,
    });
  }

  /** Inside its list: right after `afterId`, or first when it is null. */
  move(storyId: number, status: StoryStatus, afterId: number | null) {
    return this.http.patch<Story>(`${this.detailUrl(storyId)}/position`, {
      status,
      afterId,
    });
  }

  /** To the end of a column of a sprint, or of the backlog (null). */
  place(storyId: number, sprintId: number | null, status: StoryStatus) {
    return this.http.patch<Story>(`${this.detailUrl(storyId)}/place`, {
      sprintId,
      status,
    });
  }

  accept(storyId: number) {
    return this.http.post<Story>(`${this.detailUrl(storyId)}/accept`, null);
  }

  discard(storyId: number) {
    return this.http.post<void>(`${this.detailUrl(storyId)}/discard`, null);
  }

  /** What is left to accept of a request. */
  acceptBatch(batchId: string) {
    return this.http.post<{ stories: Story[] }>(
      `${API}/batches/${batchId}/accept`,
      null,
    );
  }

  /** All that a request did, except what somebody changed afterwards. */
  undoBatch(batchId: string) {
    return this.http.post<UndoResult>(`${API}/batches/${batchId}/undo`, null);
  }

  archive(storyId: number) {
    return this.http.post<void>(`${this.detailUrl(storyId)}/archive`, null);
  }

  /** Back to its column, or to the backlog if its sprint is over. */
  restore(storyId: number) {
    return this.http.post<Story>(`${this.detailUrl(storyId)}/restore`, null);
  }
}
