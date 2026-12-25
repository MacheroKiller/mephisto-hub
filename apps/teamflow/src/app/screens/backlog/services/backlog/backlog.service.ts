import { Service } from '@angular/core';
import { Story } from '../../../../core/models/story.model';
import { StoryListService } from '../../../../core/services/story-list/story-list.service';

/** The stories that are not in a sprint yet, in one single order. */
@Service({ autoProvided: false })
export class BacklogService extends StoryListService {
  readonly view = 'backlog';

  protected siblings(): Story[] {
    return this.data()?.stories ?? [];
  }
}
