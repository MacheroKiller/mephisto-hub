import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { Story } from '../../core/models/story.model';
import { ProjectService } from '../../core/services/project.service';
import { BoardColumn } from './components/board-column/board-column';
import { BoardSkeleton } from './components/board-skeleton/board-skeleton';
import { CreateStoryModal } from './modals/create-story/create-story.modal';
import { BoardService } from './services/board.service';
import { StoryMoverService } from './services/story-mover.service';

// The backend sends dates without time: read and write them in UTC, or some
// time zones would show the day before.
const DATE_FORMAT = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

@Component({
  selector: 'app-board',
  imports: [
    BoardColumn,
    BoardSkeleton,
    CdkDropListGroup,
    CreateStoryModal,
    Icon,
  ],
  providers: [BoardService, StoryMoverService],
  templateUrl: './board.screen.html',
  styleUrl: './board.screen.scss',
})
export class BoardScreen {
  private readonly projectService = inject(ProjectService);
  protected readonly board = inject(BoardService);
  protected readonly mover = inject(StoryMoverService);

  protected readonly creating = signal(false);

  protected readonly projects = computed(() =>
    this.projectService.projects.hasValue()
      ? this.projectService.projects.value()
      : [],
  );

  protected readonly sprintDates = computed(() => {
    const { startsOn, endsOn } = this.board.data()?.sprint ?? {};
    return startsOn && endsOn
      ? [startsOn, endsOn]
          .map((date) => DATE_FORMAT.format(new Date(date)))
          .join(' – ')
      : null;
  });

  protected onProjectChange(event: Event): void {
    this.projectService.select(
      Number((event.target as HTMLSelectElement).value),
    );
  }

  protected onCreated(story: Story): void {
    this.mover.shownColumn.set(story.status);
    this.mover.arrivedId.set(story.id);
    this.mover.announcement.set(`Story ${story.ref} created`);
  }
}
