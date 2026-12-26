import { httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Page } from '../../../../core/models/page.model';
import { StoryChange } from '../../../../core/models/story-change.model';
import { ProjectService } from '../../../../core/services/project/project.service';
import { ChangeList } from '../../../../shared/components/change-list/change-list';
import { SprintsService } from '../../services/sprints/sprints.service';

/** Who changed the project and its sprints. Each story has its own history. */
@Component({
  selector: 'app-project-history',
  imports: [ChangeList],
  template: `<details (toggle)="onToggle($event)">
    <summary class="project-history__title tf-label">History</summary>
    <app-change-list
      class="project-history__list"
      [changes]="changes()"
      [hasFailed]="resource.error() !== undefined"
      (retry)="resource.reload()"
    />
  </details>`,
  styleUrl: './project-history.scss',
})
export class ProjectHistory {
  private readonly projectService = inject(ProjectService);
  private readonly sprints = inject(SprintsService);

  readonly projectId = input.required<number>();

  private readonly isOpen = signal(false);

  protected readonly resource = httpResource<Page<StoryChange>>(() =>
    this.isOpen()
      ? this.projectService.historyUrl(this.projectId())
      : undefined,
  );
  protected readonly changes = computed(() =>
    this.resource.hasValue() ? this.resource.value().items : undefined,
  );

  constructor() {
    // Whatever changes the sprints writes a line here.
    effect(() => {
      this.sprints.data();
      untracked(() => this.resource.reload());
    });
  }

  protected onToggle(event: Event): void {
    this.isOpen.set((event.target as HTMLDetailsElement).open);
  }
}
