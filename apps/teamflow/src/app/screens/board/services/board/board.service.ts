import { computed, Service } from '@angular/core';
import { API } from '../../../../core/constants/api.constant';
import { COLUMNS } from '../../../../core/constants/columns.constant';
import { Story } from '../../../../core/models/story.model';
import { StoryListService } from '../../../../core/services/story-list/story-list.service';
import { Column } from '../../models/column.model';

/** The stories of the active sprint, by column. */
@Service({ autoProvided: false })
export class BoardService extends StoryListService {
  homeUrl(): string {
    return '/';
  }

  sprintId(): number | undefined {
    return this.data()?.sprint?.id;
  }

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

  readonly plannedSprints = computed(
    () => this.data()?.openSprints.filter((s) => s.status === 'PLANNED') ?? [],
  );

  protected listUrl(projectId: number): string {
    return `${API}/projects/${projectId}/board`;
  }

  protected siblings(storyId: number): Story[] {
    return this.columnOf(storyId)?.stories ?? [];
  }
}
