import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, IconName } from '@mephisto-hub/design-system-ui';
import { Sprint } from '../../../../core/models/sprint.model';
import { Story, StoryStatus } from '../../../../core/models/story.model';
import { User } from '../../../../core/models/user.model';
import { firstParagraph } from '../../../../core/utils/first-paragraph.util';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { COLUMNS } from '../../../../core/constants/columns.constant';

@Component({
  selector: 'app-story-card',
  imports: [Avatar, CdkMenu, CdkMenuItem, CdkMenuTrigger, Icon, RouterLink],
  templateUrl: './story-card.html',
  styleUrl: './story-card.scss',
  host: {
    class: 'story-card',
    '[class.story-card--in-progress]': "story().status === 'IN_PROGRESS'",
    '[class.story-card--done]': "story().status === 'DONE'",
  },
})
export class StoryCard {
  readonly story = input.required<Story>();
  readonly url = input.required<string>();
  readonly assignee = input<User>();
  readonly plannedSprints = input<Sprint[]>([]);
  readonly isFirst = input(false);
  readonly isLast = input(false);

  readonly sendTo = output<StoryStatus>();
  /** To a planned sprint, or to the backlog (null). */
  readonly transfer = output<number | null>();
  readonly shift = output<-1 | 1>();

  /** The whole description is in the detail. */
  protected readonly summary = computed(() =>
    firstParagraph(this.story().description ?? ''),
  );

  protected readonly otherColumns = computed(() => {
    const current = COLUMNS.findIndex((c) => c.status === this.story().status);
    return COLUMNS.map((column, index) => ({
      ...column,
      icon: (index < current ? 'arrow-back' : 'arrow-forward') as IconName,
    })).filter((_, index) => index !== current);
  });
}
