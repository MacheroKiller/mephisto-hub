import { Component, computed, inject } from '@angular/core';
import { CdkDropList, CdkDrag, CdkDragDrop } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { Story, StoryStatus } from '../../core/models/story.model';
import { StoryService } from '../../core/services/story.service';

interface ColumnDef {
  status: StoryStatus;
  label: string;
}

const COLUMNS: ColumnDef[] = [
  { status: 'TODO', label: 'TODO' },
  { status: 'IN_PROGRESS', label: 'IN PROGRESS' },
  { status: 'DONE', label: 'DONE' },
];

@Component({
  selector: 'app-board',
  imports: [CdkDropList, CdkDrag, MatButtonModule],
  templateUrl: './board.screen.html',
  styleUrl: './board.screen.scss',
})
export class BoardScreen {
  private readonly storyService = inject(StoryService);

  // Fixed for now: the redesign replaces it with the user's project.
  private readonly projectId = 1;

  protected readonly columns = COLUMNS;
  protected readonly storiesResource = this.storyService.storiesOf(
    this.projectId,
  );

  protected storiesByStatus(status: StoryStatus) {
    return computed(() =>
      this.storiesResource.hasValue()
        ? this.storiesResource.value().filter((s) => s.status === status)
        : [],
    );
  }

  protected connectedLists(): string[] {
    return this.columns.map((c) => `column-${c.status}`);
  }

  protected initials(assigneeId: number | null): string {
    return assigneeId ? 'ME' : '?';
  }

  protected onDrop(event: CdkDragDrop<Story[]>, newStatus: StoryStatus): void {
    const story = event.item.data as Story;

    if (event.previousContainer === event.container) {
      // Reordering inside a column is not saved yet.
      return;
    }

    // Optimistic update: change it here before the backend confirms.
    this.setStatus(story.id, newStatus);

    this.storyService.updateStatus(story.id, newStatus).subscribe({
      error: () => {
        this.setStatus(story.id, story.status);
      },
    });
  }

  private setStatus(storyId: number, status: StoryStatus): void {
    // The session may have ended, or the list failed, while the request ran.
    if (!this.storiesResource.hasValue()) return;

    this.storiesResource.update((stories) =>
      stories?.map((s) => (s.id === storyId ? { ...s, status } : s)),
    );
  }
}
