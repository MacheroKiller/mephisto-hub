import { Component, inject, input, output } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { ProjectMenu } from '../project-menu/project-menu';

/** The top of a list of stories: project, title and New story. */
@Component({
  selector: 'app-screen-header',
  imports: [Icon, ProjectMenu],
  templateUrl: './screen-header.html',
  styleUrl: './screen-header.scss',
})
export class ScreenHeader {
  protected readonly list = inject(StoryListService);

  /** Null while it is not known yet. */
  readonly heading = input.required<string | null>();
  readonly note = input<string | null>(null);
  readonly create = output();

  constructor() {
    // On phones the page scrolls: another list starts at its top.
    document.documentElement.scrollTop = 0;
  }
}
