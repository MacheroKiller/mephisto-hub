import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Story } from '../../core/models/story.model';
import { StoryListService } from '../../core/services/story-list/story-list.service';
import { focusFirst } from '../../core/utils/focus-first.util';
import { ListNotice } from '../../shared/components/list-notice/list-notice';
import { ListProblem } from '../../shared/components/list-problem/list-problem';
import { ProposalCard } from '../../shared/components/proposal-card/proposal-card';
import { ProposalRequests } from '../../shared/components/proposal-requests/proposal-requests';
import { ScreenHeader } from '../../shared/components/screen-header/screen-header';
import { Toast } from '../../shared/components/toast/toast';
import { CreateStoryModal } from '../../shared/modals/create-story/create-story.modal';
import { BacklogRow } from './components/backlog-row/backlog-row';
import { BacklogService } from './services/backlog/backlog.service';

@Component({
  selector: 'app-backlog',
  imports: [
    BacklogRow,
    CreateStoryModal,
    ListNotice,
    ListProblem,
    ProposalCard,
    ProposalRequests,
    RouterLink,
    RouterOutlet,
    ScreenHeader,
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
  private readonly injector = inject(Injector);
  protected readonly backlog = inject(BacklogService);

  protected readonly creating = signal(false);
  protected readonly skeletonRows = Array(5);

  /** The proposals do not count until somebody accepts them. */
  protected readonly count = computed(() => {
    const count = this.backlog
      .data()
      ?.stories.filter((s) => !s.proposal).length;
    if (count === undefined) return null;
    return count === 1 ? '1 story' : `${count} stories`;
  });

  /** The row disappears, so the focus goes to the next one. */
  protected onAddToSprint(story: Story): void {
    const stories = this.stories();
    const index = stories.indexOf(story);
    const next = stories[index + 1] ?? stories[index - 1];
    this.backlog.transfer(story);
    this.focusLater(`story-${next?.id}`, 'screen-title');
  }

  protected onShift(story: Story, step: -1 | 1): void {
    const index = this.stories().indexOf(story);
    this.backlog.place(story.id, story.status, index + step);
    this.backlog.save(story);
    this.focusLater(`story-${story.id}`);
  }

  private stories(): Story[] {
    return this.backlog.data()?.stories ?? [];
  }

  private focusLater(...ids: string[]): void {
    afterNextRender(() => focusFirst(...ids), { injector: this.injector });
  }
}
