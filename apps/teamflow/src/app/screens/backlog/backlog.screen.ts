import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { StoryListService } from '../../core/services/story-list/story-list.service';
import { countStories } from '../../core/utils/count-stories.util';
import { ListNotice } from '../../shared/components/list-notice/list-notice';
import { ListProblem } from '../../shared/components/list-problem/list-problem';
import { ProposalRequests } from '../../shared/components/proposal-requests/proposal-requests';
import { ScreenHeader } from '../../shared/components/screen-header/screen-header';
import { StoryRows } from '../../shared/components/story-rows/story-rows';
import { Toast } from '../../shared/components/toast/toast';
import { CreateStoryModal } from '../../shared/modals/create-story/create-story.modal';
import { BacklogService } from './services/backlog/backlog.service';

@Component({
  selector: 'app-backlog',
  imports: [
    CreateStoryModal,
    ListNotice,
    ListProblem,
    ProposalRequests,
    RouterLink,
    RouterOutlet,
    ScreenHeader,
    StoryRows,
    Toast,
  ],
  providers: [
    BacklogService,
    { provide: StoryListService, useExisting: BacklogService },
  ],
  templateUrl: './backlog.screen.html',
  styleUrl: './backlog.screen.scss',
})
export class BacklogScreen {
  protected readonly backlog = inject(BacklogService);

  protected readonly creating = signal(false);

  /** The proposals do not count until somebody accepts them. */
  protected readonly count = computed(() => {
    const stories = this.backlog.data()?.stories;
    return stories
      ? countStories(stories.filter((s) => !s.proposal).length)
      : null;
  });
}
