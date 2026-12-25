import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  DragStartDelay,
} from '@angular/cdk/drag-drop';
import { Component, inject, input, output } from '@angular/core';
import { Story, StoryStatus } from '../../../../core/models/story.model';
import { User } from '../../../../core/models/user.model';
import { ProposalCard } from '../../../../shared/components/proposal-card/proposal-card';
import { Column } from '../../models/column.model';
import { BoardService } from '../../services/board/board.service';
import { StoryMoverService } from '../../services/story-mover/story-mover.service';
import { StoryCard } from '../story-card/story-card';

@Component({
  selector: 'app-board-column',
  imports: [CdkDrag, CdkDropList, ProposalCard, StoryCard],
  templateUrl: './board-column.html',
  styleUrl: './board-column.scss',
  host: {
    role: 'group',
    '[attr.aria-labelledby]': "'column-' + column().status",
    '[class]': "'board-column--' + column().status.toLowerCase()",
    '[class.board-column--shown]': 'mover.shownColumn() === column().status',
  },
})
export class BoardColumn {
  protected readonly board = inject(BoardService);
  protected readonly mover = inject(StoryMoverService);

  readonly column = input.required<Column>();
  readonly members = input.required<ReadonlyMap<number, User>>();
  readonly isLoading = input(false);

  readonly accept = output<Story>();
  readonly discard = output<Story>();

  protected readonly skeletonCards = Array(2);

  /** On a touch screen a quick gesture scrolls, and holding a card drags it. */
  protected readonly dragDelay: DragStartDelay = { touch: 250, mouse: 0 };

  protected onDrop(event: CdkDragDrop<StoryStatus, StoryStatus, Story>): void {
    const isSamePlace =
      event.previousContainer === event.container &&
      event.previousIndex === event.currentIndex;
    if (isSamePlace) return;

    this.mover.drop(event.item.data, event.container.data, event.currentIndex);
  }
}
