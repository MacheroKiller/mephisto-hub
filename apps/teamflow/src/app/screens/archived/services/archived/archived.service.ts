import { httpResource } from '@angular/common/http';
import { computed, inject, linkedSignal, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API } from '../../../../core/constants/api.constant';
import { Page } from '../../../../core/models/page.model';
import { Story } from '../../../../core/models/story.model';
import { ProjectService } from '../../../../core/services/project/project.service';
import { StoryService } from '../../../../core/services/story/story.service';

const PAGE_SIZE = 50;

/** The archived stories of the current project, the last archived first. */
@Service({ autoProvided: false })
export class ArchivedService {
  private readonly projectService = inject(ProjectService);
  private readonly storyService = inject(StoryService);

  readonly project = this.projectService.current;

  /** Another project starts at its first page. */
  readonly page = linkedSignal({ source: this.project, computation: () => 1 });

  private readonly list = httpResource<Page<Story>>(() => {
    const project = this.project();
    return (
      project && {
        url: `${API}/stories`,
        params: {
          projectId: project.id,
          archived: true,
          page: this.page(),
          size: PAGE_SIZE,
        },
      }
    );
  });

  /** Undefined while there is nothing to show. */
  readonly data = computed(() =>
    this.list.hasValue() ? this.list.value() : undefined,
  );

  readonly state = computed(() => {
    const { projects, current } = this.projectService;
    if (projects.error() || this.list.error()) return 'error';
    if (projects.hasValue() && !current()) return 'no-project';
    return this.data() ? 'ready' : 'loading';
  });

  /** The stories that are coming back now. */
  readonly restoring = signal<ReadonlySet<number>>(new Set());

  retry(): void {
    if (this.projectService.projects.error()) {
      this.projectService.projects.reload();
    } else {
      this.list.reload();
    }
  }

  async restore(story: Story): Promise<Story> {
    this.restoring.update((ids) => new Set(ids).add(story.id));
    try {
      const restored = await firstValueFrom(
        this.storyService.restore(story.id),
      );
      this.remove(story.id);
      return restored;
    } finally {
      this.restoring.update(
        (ids) => new Set([...ids].filter((id) => id !== story.id)),
      );
    }
  }

  private remove(storyId: number): void {
    const data = this.data();
    // The user may have opened another page in the meantime.
    if (!data?.items.some((s) => s.id === storyId)) return;

    const items = data.items.filter((s) => s.id !== storyId);
    this.list.set({ ...data, items, totalItems: data.totalItems - 1 });
    if (data.totalPages === 1) return;

    // The stories of the next pages move one place up.
    if (items.length === 0 && data.page > 1) this.page.set(data.page - 1);
    else this.list.reload();
  }
}
