import { Component, inject, input } from '@angular/core';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { NoProjects } from '../no-projects/no-projects';
import { Problem } from '../problem/problem';

/** Why a list of stories cannot be shown. */
@Component({
  selector: 'app-list-problem',
  imports: [NoProjects, Problem],
  templateUrl: './list-problem.html',
  host: { class: 'list-problem' },
})
export class ListProblem {
  protected readonly list = inject(StoryListService);

  readonly listName = input.required<string>();
}
