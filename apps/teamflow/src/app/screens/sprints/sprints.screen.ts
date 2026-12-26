import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { SprintSummary } from '../../core/models/sprint.model';
import { formatDate, formatDays } from '../../core/utils/format-date.util';
import { NoProjects } from '../../shared/components/no-projects/no-projects';
import { Problem } from '../../shared/components/problem/problem';
import { ProjectMenu } from '../../shared/components/project-menu/project-menu';
import { Toast } from '../../shared/components/toast/toast';
import { SprintFormModal } from '../../shared/modals/sprint-form/sprint-form.modal';
import { ProjectHistory } from './components/project-history/project-history';
import { SprintCard } from './components/sprint-card/sprint-card';
import { SprintsService } from './services/sprints/sprints.service';

/** The sprints of a project: the active one, the planned and the finished. */
@Component({
  selector: 'app-sprints',
  imports: [
    Icon,
    NoProjects,
    Problem,
    ProjectHistory,
    ProjectMenu,
    RouterLink,
    SprintCard,
    SprintFormModal,
    Toast,
  ],
  providers: [SprintsService],
  templateUrl: './sprints.screen.html',
  styleUrl: './sprints.screen.scss',
})
export class SprintsScreen {
  protected readonly sprints = inject(SprintsService);

  protected readonly creating = signal(false);
  protected readonly skeletonCards = Array(3);

  /** Null while it loads. */
  protected readonly note = computed(() => {
    if (!this.sprints.data()) return null;
    const planned = this.sprints.planned().length;
    const closed = this.sprints.closed().length;
    return `${planned} planned · ${closed} finished`;
  });
  protected readonly closed = computed(() =>
    this.sprints.closed().map((sprint) => ({
      ...sprint,
      when: describeEnd(sprint),
    })),
  );

  constructor() {
    // On phones the page scrolls: another screen starts at its top.
    document.documentElement.scrollTop = 0;
  }
}

function describeEnd(sprint: SprintSummary): string | null {
  return sprint.finishedAt
    ? `Finished ${formatDate(sprint.finishedAt)}`
    : formatDays(sprint);
}
