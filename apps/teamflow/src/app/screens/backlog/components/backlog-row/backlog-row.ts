import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { Story } from '../../../../core/models/story.model';
import { User } from '../../../../core/models/user.model';
import { Avatar } from '../../../../shared/components/avatar/avatar';

@Component({
  selector: 'app-backlog-row',
  imports: [Avatar, CdkMenu, CdkMenuItem, CdkMenuTrigger, Icon, RouterLink],
  templateUrl: './backlog-row.html',
  styleUrl: './backlog-row.scss',
})
export class BacklogRow {
  readonly story = input.required<Story>();
  readonly url = input.required<string>();
  readonly assignee = input<User>();
  /** Undefined when there is no sprint to add it to. */
  readonly sprintName = input<string>();
  readonly isFirst = input(false);
  readonly isLast = input(false);

  readonly addToSprint = output();
  readonly shift = output<-1 | 1>();
}
