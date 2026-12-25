import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { Proposal, Story } from '../../../core/models/story.model';
import { User } from '../../../core/models/user.model';
import { firstParagraph } from '../../../core/utils/first-paragraph.util';
import { Avatar } from '../avatar/avatar';

/** A story that an assistant proposes. It has no place until it is accepted. */
@Component({
  selector: 'app-proposal-card',
  imports: [Avatar, Icon, RouterLink],
  templateUrl: './proposal-card.html',
  styleUrl: './proposal-card.scss',
})
export class ProposalCard {
  readonly story = input.required<Story>();
  readonly proposal = input.required<Proposal>();
  readonly url = input.required<string>();
  readonly assignee = input<User>();

  readonly accept = output();
  readonly discard = output();

  protected readonly summary = computed(() =>
    firstParagraph(this.story().description ?? ''),
  );
}
