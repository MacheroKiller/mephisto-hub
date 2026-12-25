import { computed, Service } from '@angular/core';
import { COLUMNS } from '../../../../core/constants/columns.constant';
import { Story } from '../../../../core/models/story.model';
import { StoryListService } from '../../../../core/services/story-list/story-list.service';
import { Column } from '../../models/column.model';

/** The stories of the active sprint, by column. */
@Service({ autoProvided: false })
export class BoardService extends StoryListService {
  readonly view = 'board';

  readonly columns = computed<Column[]>(() =>
    COLUMNS.map((column) => {
      const stories = (this.data()?.stories ?? []).filter(
        (s) => s.status === column.status,
      );
      return {
        ...column,
        stories,
        count: stories.filter((s) => !s.proposal).length,
      };
    }),
  );

  columnOf(storyId: number): Column | undefined {
    return this.columns().find((column) =>
      column.stories.some((s) => s.id === storyId),
    );
  }

  protected siblings(storyId: number): Story[] {
    return this.columnOf(storyId)?.stories ?? [];
  }
}
