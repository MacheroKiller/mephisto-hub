import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  Component,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { KeptStory } from '../../../core/models/story-change.model';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { StoryService } from '../../../core/services/story/story.service';
import {
  describeAuthor,
  describeChange,
} from '../../../core/utils/describe-change.util';

// The list and the story opened over it have one each.
let count = 0;

/**
 * Asks before undoing all that a request did, and then tells what stays
 * because somebody changed it later.
 */
@Component({
  selector: 'app-undo-request-modal',
  templateUrl: './undo-request.modal.html',
  styleUrl: './undo-request.modal.scss',
})
export class UndoRequestModal {
  private readonly storyService = inject(StoryService);
  private readonly list = inject(StoryListService);

  protected readonly id = `undo-request-${count++}`;

  readonly undone = output();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  private batchId = '';
  protected readonly author = signal('');
  protected readonly isWorking = signal(false);
  protected readonly failure = signal<string | null>(null);
  /** Null until it is undone. */
  protected readonly kept = signal<
    { ref: number; title: string; changes: string[] }[] | null
  >(null);

  start(batchId: string, author: string): void {
    this.batchId = batchId;
    this.author.set(author);
    this.failure.set(null);
    this.kept.set(null);
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async undo(): Promise<void> {
    this.isWorking.set(true);
    this.failure.set(null);
    try {
      const { kept } = await firstValueFrom(
        this.storyService.undoBatch(this.batchId),
      );
      this.list.refresh();
      this.undone.emit();
      if (kept.length) {
        this.kept.set(kept.map(describe));
        return;
      }
      this.close();
      this.list.notice.set({
        text: `The request of ${this.author()} was undone`,
        isError: false,
      });
    } catch (error) {
      const wasUndone =
        error instanceof HttpErrorResponse &&
        error.status === HttpStatusCode.Conflict;
      this.failure.set(
        wasUndone
          ? 'Somebody has already undone it.'
          : 'Could not undo it. Try again.',
      );
      if (wasUndone) this.list.refresh();
    } finally {
      this.isWorking.set(false);
    }
  }
}

function describe({ ref, title, changes }: KeptStory) {
  const texts = changes.map((c) => `${describeAuthor(c)} ${describeChange(c)}`);
  // Without later changes, it is its sprint that does not allow more.
  if (!texts.length) texts.push('Its sprint is finished');
  return { ref, title, changes: [...new Set(texts)] };
}
