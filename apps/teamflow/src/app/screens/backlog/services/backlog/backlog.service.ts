import { Service } from '@angular/core';
import { API } from '../../../../core/constants/api.constant';
import { Story } from '../../../../core/models/story.model';
import { StoryListService } from '../../../../core/services/story-list/story-list.service';

/** The stories that are not in a sprint yet, in one single order. */
@Service({ autoProvided: false })
export class BacklogService extends StoryListService {
  homeUrl(): string {
    return '/backlog';
  }

  sprintId(): null {
    return null;
  }

  protected listUrl(projectId: number): string {
    return `${API}/projects/${projectId}/backlog`;
  }

  protected siblings(): Story[] {
    return this.data()?.stories ?? [];
  }
}
