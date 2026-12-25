import { httpResource } from '@angular/common/http';
import { computed, effect, inject, Service } from '@angular/core';
import { Page } from '../../../../core/models/page.model';
import { SprintSummary } from '../../../../core/models/sprint.model';
import { LiveService } from '../../../../core/services/live/live.service';
import { ProjectService } from '../../../../core/services/project/project.service';
import { SprintService } from '../../../../core/services/sprint/sprint.service';
import { reloadWhenIdle } from '../../../../core/utils/reload-when-idle.util';
import { sortPlanned } from '../../../../core/utils/sort-planned.util';

/** The sprints of the current project, also as others change them. */
@Service({ autoProvided: false })
export class SprintsService {
  private readonly liveService = inject(LiveService);
  private readonly projectService = inject(ProjectService);
  private readonly sprintService = inject(SprintService);

  readonly projectId = computed(() => this.projectService.current()?.id);

  private readonly list = httpResource<Page<SprintSummary>>(() => {
    const projectId = this.projectId();
    return projectId ? this.sprintService.listUrl(projectId) : undefined;
  });

  /** Undefined while there is nothing to show. The newest first. */
  readonly data = computed(() =>
    this.list.hasValue() ? this.list.value().items : undefined,
  );

  readonly state = computed(() => {
    const { projects, current } = this.projectService;
    if (projects.error() || this.list.error()) return 'error';
    if (projects.hasValue() && !current()) return 'no-project';
    return this.data() ? 'ready' : 'loading';
  });

  readonly active = computed(() =>
    this.data()?.find((s) => s.status === 'ACTIVE'),
  );
  readonly planned = computed(() => sortPlanned(this.data() ?? []));
  /** The last finished first. */
  readonly closed = computed(() =>
    (this.data() ?? [])
      .filter((s) => s.status === 'CLOSED')
      .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? '')),
  );

  /** Reads them again, with what each one holds. */
  readonly refresh = reloadWhenIdle(this.list);

  constructor() {
    effect((onCleanup) => {
      const projectId = this.projectId();
      if (!projectId) return;
      let isConnected = false;
      onCleanup(
        this.liveService.follow(projectId, ({ storyId }) => {
          this.refresh();
          // Also the projects may have changed, as in the lists of stories.
          if (storyId === null && isConnected) this.projectService.refresh();
          isConnected = true;
        }),
      );
    });
  }

  retry(): void {
    if (this.projectService.projects.error()) {
      this.projectService.projects.reload();
    } else {
      this.list.reload();
    }
  }
}
