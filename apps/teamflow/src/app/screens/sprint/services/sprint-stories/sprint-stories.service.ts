import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SprintReport } from '../../../../core/models/sprint.model';
import { Story } from '../../../../core/models/story.model';
import { SprintService } from '../../../../core/services/sprint/sprint.service';
import { StoryListService } from '../../../../core/services/story-list/story-list.service';
import { reloadWhenIdle } from '../../../../core/utils/reload-when-idle.util';

/**
 * One sprint: its report and, while it is planned, its stories in one single
 * order.
 */
@Service({ autoProvided: false })
export class SprintStoriesService extends StoryListService {
  private readonly sprintService = inject(SprintService);

  /** From the address. Null until the screen says it. */
  readonly openId = signal<number | null>(null);

  readonly reportResource = httpResource<SprintReport>(() => {
    const id = this.openId();
    return id === null ? undefined : this.sprintService.reportUrl(id);
  });
  readonly report = computed(() =>
    this.reportResource.hasValue() ? this.reportResource.value() : undefined,
  );
  readonly refreshReport = reloadWhenIdle(this.reportResource);

  constructor() {
    super();
    this.liveChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.refreshReport());
  }

  homeUrl(): string {
    return `/sprints/${this.openId()}`;
  }

  sprintId(): number | undefined {
    return this.openId() ?? undefined;
  }

  /** Only a planned sprint is a list to order. The rest show their report. */
  protected listUrl(): string | undefined {
    const sprint = this.report()?.sprint;
    return sprint?.status === 'PLANNED'
      ? this.sprintService.storiesUrl(sprint.id)
      : undefined;
  }

  protected siblings(): Story[] {
    return this.data()?.stories ?? [];
  }
}
