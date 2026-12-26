import { Component, computed, input, output } from '@angular/core';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { Member } from '../../models/member.model';

@Component({
  selector: 'app-member-row',
  imports: [Avatar],
  templateUrl: './member-row.html',
  styleUrl: './member-row.scss',
})
export class MemberRow {
  readonly member = input.required<Member>();
  readonly isMe = input(false);
  /** Without it, the row only tells who it is. */
  readonly canGo = input(false);
  readonly remove = output();

  protected readonly action = computed(() =>
    this.isMe() ? 'Leave' : 'Remove',
  );
}
