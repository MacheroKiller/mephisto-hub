import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { COLUMNS } from '../../../core/constants/columns.constant';
import { Sprint } from '../../../core/models/sprint.model';
import { Story } from '../../../core/models/story.model';
import { User } from '../../../core/models/user.model';
import { Avatar } from '../avatar/avatar';

@Component({
  selector: 'app-story-row',
  imports: [Avatar, CdkMenu, CdkMenuItem, CdkMenuTrigger, Icon, RouterLink],
  templateUrl: './story-row.html',
  styleUrl: './story-row.scss',
})
export class StoryRow {
  readonly story = input.required<Story>();
  readonly url = input.required<string>();
  readonly assignee = input<User>();
  /** The sprint that a button of its own offers. */
  readonly quickSprint = input<Sprint>();
  /** The sprints where its menu can take it. */
  readonly sprints = input<Sprint[]>([]);
  readonly canGoToBacklog = input(false);
  readonly isFirst = input(false);
  readonly isLast = input(false);

  /** Of what started in another sprint: its place on the board from day one. */
  protected readonly startedIn = computed(() => {
    const { status } = this.story();
    return status === 'TODO'
      ? null
      : COLUMNS.find((c) => c.status === status)?.label;
  });

  /** To a sprint, or to the backlog (null). */
  readonly transfer = output<number | null>();
  readonly shift = output<-1 | 1>();
}
