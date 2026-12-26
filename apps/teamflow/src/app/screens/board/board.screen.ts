import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Story } from '../../core/models/story.model';
import { StoryListService } from '../../core/services/story-list/story-list.service';
import { formatDays } from '../../core/utils/format-date.util';
import { ListNotice } from '../../shared/components/list-notice/list-notice';
import { ListProblem } from '../../shared/components/list-problem/list-problem';
import { ProposalRequests } from '../../shared/components/proposal-requests/proposal-requests';
import { ScreenHeader } from '../../shared/components/screen-header/screen-header';
import { Toast } from '../../shared/components/toast/toast';
import { CreateStoryModal } from '../../shared/modals/create-story/create-story.modal';
import { BoardColumn } from './components/board-column/board-column';
import { NoSprint } from './components/no-sprint/no-sprint';
import { BoardService } from './services/board/board.service';
import { StoryMoverService } from './services/story-mover/story-mover.service';

@Component({
  selector: 'app-board',
  imports: [
    BoardColumn,
    CdkDropListGroup,
    CreateStoryModal,
    ListNotice,
    ListProblem,
    NoSprint,
    ProposalRequests,
    RouterOutlet,
    ScreenHeader,
    Toast,
  ],
  providers: [
    BoardService,
    { provide: StoryListService, useExisting: BoardService },
    StoryMoverService,
  ],
  templateUrl: './board.screen.html',
  styleUrl: './board.screen.scss',
})
export class BoardScreen {
  protected readonly board = inject(BoardService);
  protected readonly mover = inject(StoryMoverService);

  protected readonly creating = signal(false);

  /** Null while it loads. */
  protected readonly title = computed(() => {
    const data = this.board.data();
    return data ? (data.sprint?.name ?? 'No active sprint') : null;
  });

  protected readonly sprintDates = computed(() => {
    const sprint = this.board.data()?.sprint;
    return sprint ? formatDays(sprint) : null;
  });

  protected onCreated(story: Story): void {
    this.mover.announcement.set(`Story ${story.ref} created`);
    if (!this.board.columnOf(story.id)) return;
    this.mover.shownColumn.set(story.status);
    this.mover.arrivedId.set(story.id);
  }
}
