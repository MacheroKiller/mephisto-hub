import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { SprintStatus } from '../../core/models/sprint.model';
import { ProjectService } from '../../core/services/project/project.service';
import { StoryListService } from '../../core/services/story-list/story-list.service';
import { formatDate, formatDays } from '../../core/utils/format-date.util';
import { ListNotice } from '../../shared/components/list-notice/list-notice';
import { ListProblem } from '../../shared/components/list-problem/list-problem';
import { Problem } from '../../shared/components/problem/problem';
import { ProposalRequests } from '../../shared/components/proposal-requests/proposal-requests';
import { SprintActions } from '../../shared/components/sprint-actions/sprint-actions';
import { StoryRows } from '../../shared/components/story-rows/story-rows';
import { Toast } from '../../shared/components/toast/toast';
import { CreateStoryModal } from '../../shared/modals/create-story/create-story.modal';
import { SprintReportView } from './components/sprint-report/sprint-report';
import { SprintStoriesService } from './services/sprint-stories/sprint-stories.service';

const STATUS: Record<SprintStatus, string> = {
  PLANNED: 'Planned',
  ACTIVE: 'Active',
  CLOSED: 'Finished',
};

/** One sprint: the stories of a planned one, or the report of the others. */
@Component({
  selector: 'app-sprint',
  imports: [
    CreateStoryModal,
    Icon,
    ListNotice,
    ListProblem,
    Problem,
    ProposalRequests,
    RouterLink,
    RouterOutlet,
    SprintActions,
    SprintReportView,
    StoryRows,
    Toast,
  ],
  providers: [
    SprintStoriesService,
    { provide: StoryListService, useExisting: SprintStoriesService },
  ],
  templateUrl: './sprint.screen.html',
  styleUrl: './sprint.screen.scss',
})
export class SprintScreen {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly projectService = inject(ProjectService);
  protected readonly stories = inject(SprintStoriesService);

  /** From the route. */
  readonly sprintId = input.required<string>();

  protected readonly creating = signal(false);

  protected readonly report = this.stories.report;

  /** 400 when the address does not even have a number. */
  protected readonly isMissing = computed(() => {
    const error = this.stories.reportResource.error();
    return (
      error instanceof HttpErrorResponse &&
      (error.status === HttpStatusCode.NotFound ||
        error.status === HttpStatusCode.BadRequest)
    );
  });

  /** Null while it loads. */
  protected readonly status = computed(() => {
    const sprint = this.report()?.sprint;
    if (!sprint) return null;
    return sprint.finishedAt
      ? `Finished ${formatDate(sprint.finishedAt)}`
      : STATUS[sprint.status];
  });
  protected readonly days = computed(() => {
    const sprint = this.report()?.sprint;
    return sprint ? formatDays(sprint) : null;
  });

  /** Until its list is here, nobody knows if another sprint is active. */
  protected readonly activeSprint = computed(() => this.stories.data()?.sprint);

  constructor() {
    // On phones the page scrolls: another screen starts at its top.
    document.documentElement.scrollTop = 0;

    effect(() => this.stories.openId.set(Number(this.sprintId())));
    effect(() => {
      const report = this.report();
      if (!report) return;
      untracked(() => {
        // The story that is open over it has its own title.
        if (!this.router.url.includes('/stories/')) {
          this.title.setTitle(`${report.sprint.name} · TeamFlow`);
        }
        // A link can open a sprint of another project.
        if (this.projectService.current()?.id !== report.project.id) {
          this.projectService.select(report.project.id);
        }
      });
    });
  }

  protected onChanged(): void {
    this.stories.refreshReport();
    this.stories.refresh();
  }

  protected onDeleted(): void {
    this.router.navigateByUrl('/sprints', { replaceUrl: true });
  }
}
