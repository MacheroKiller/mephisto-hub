import { Component, computed, inject, input, output } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ProjectService } from '../../../core/services/project/project.service';
import { StoryListService } from '../../../core/services/story-list/story-list.service';

/** The top of a list of stories: project, title and New story. */
@Component({
  selector: 'app-screen-header',
  imports: [Icon],
  templateUrl: './screen-header.html',
  styleUrl: './screen-header.scss',
})
export class ScreenHeader {
  private readonly projectService = inject(ProjectService);
  protected readonly list = inject(StoryListService);

  /** Null while it is not known yet. */
  readonly heading = input.required<string | null>();
  readonly note = input<string | null>(null);
  readonly create = output();

  protected readonly project = computed(
    () => this.list.data()?.project ?? this.projectService.current(),
  );
  protected readonly selectedId = computed(() => this.project()?.id);

  protected readonly projects = computed(() =>
    this.projectService.projects.hasValue()
      ? this.projectService.projects.value()
      : [],
  );

  constructor() {
    // On phones the page scrolls: another list starts at its top.
    document.documentElement.scrollTop = 0;
  }

  protected onProjectChange(event: Event): void {
    this.projectService.select(
      Number((event.target as HTMLSelectElement).value),
    );
  }
}
