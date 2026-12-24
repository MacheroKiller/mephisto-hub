import { Component, inject, input } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { StoryListService } from '../../../core/services/story-list.service';

/** Why a list of stories cannot be shown. */
@Component({
  selector: 'app-list-problem',
  imports: [Icon],
  templateUrl: './list-problem.html',
  styleUrl: './list-problem.scss',
})
export class ListProblem {
  protected readonly list = inject(StoryListService);

  readonly listName = input.required<string>();
}
