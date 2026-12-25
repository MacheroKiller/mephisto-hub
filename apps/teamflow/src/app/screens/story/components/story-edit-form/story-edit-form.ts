import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, submit } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import {
  isSameDraft,
  rebaseDraft,
  storyDraftSchema,
  toContent,
  toDraft,
} from '../../../../core/models/story-draft.model';
import { Story, StoryContent } from '../../../../core/models/story.model';
import { User } from '../../../../core/models/user.model';
import { StoryService } from '../../../../core/services/story/story.service';
import { StoryFields } from '../../../../shared/components/story-fields/story-fields';

const ARCHIVED_MESSAGE =
  'This story was archived. Copy your text before closing: it cannot be saved here.';
const CLOSED_MESSAGE =
  'Its sprint has just finished. Copy your text before closing: it cannot be saved here.';

@Component({
  selector: 'app-story-edit-form',
  imports: [StoryFields],
  templateUrl: './story-edit-form.html',
  styleUrl: './story-edit-form.scss',
})
export class StoryEditForm {
  private readonly storyService = inject(StoryService);

  readonly story = input.required<Story>();
  readonly members = input.required<User[]>();

  readonly saved = output<Story>();
  readonly cancelled = output();

  private readonly fields = viewChild.required(StoryFields);
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');

  protected readonly draft = linkedSignal(() => toDraft(this.story()));
  protected readonly storyForm = form(this.draft, storyDraftSchema);
  protected readonly failure = signal<string | null>(null);

  /** What another person saved while this one was writing. */
  protected readonly theirs = signal<Story | null>(null);
  /** The version that the draft changes, and that saving replaces. */
  private readonly base = computed(() => this.theirs() ?? this.story());

  /** What the other person changed, and whether saving replaces it. */
  protected readonly theirChanges = computed(() => {
    const theirs = this.theirs();
    if (!theirs) return [];
    const original = this.story();
    const mine = toContent(this.draft());
    const assignee = this.members().find((m) => m.id === theirs.assigneeId);
    const fields: { key: keyof StoryContent; label: string; value: string }[] =
      [
        { key: 'title', label: 'Title', value: theirs.title },
        {
          key: 'description',
          label: 'Description',
          value: theirs.description ?? 'No description',
        },
        {
          key: 'assigneeId',
          label: 'Assignee',
          value: assignee?.displayName ?? 'Unassigned',
        },
      ];
    return fields
      .filter(({ key }) => theirs[key] !== original[key])
      .map((field) => ({
        ...field,
        isReplaced: theirs[field.key] !== mine[field.key],
      }));
  });

  readonly hasChanges = computed(
    () => !isSameDraft(this.draft(), toDraft(this.base())),
  );

  constructor() {
    afterNextRender(() => this.fields().focus());
    // The warning comes above the fields, which may be scrolled.
    afterRenderEffect(() => {
      if (this.theirs()) this.body().nativeElement.scrollTop = 0;
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.storyForm, {
      onInvalid: () => this.fields().focus(),
      action: async () => {
        try {
          await this.save(this.base().version);
        } catch (error) {
          await this.explain(error);
        }
        return undefined;
      },
    });
  }

  private async save(version: number): Promise<void> {
    const content = toContent(this.draft());
    this.saved.emit(
      await firstValueFrom(
        this.storyService.edit(this.story().id, version, content),
      ),
    );
  }

  private async explain(error: unknown): Promise<void> {
    const status = error instanceof HttpErrorResponse ? error.status : 0;
    if (status === HttpStatusCode.NotFound) {
      this.failure.set(ARCHIVED_MESSAGE);
      return;
    }
    if (status !== HttpStatusCode.Conflict) {
      this.failure.set('Could not save the story. Your text is still here.');
      return;
    }

    try {
      const { story, storySprint } = await firstValueFrom(
        this.storyService.detail(this.story().id),
      );
      if (storySprint?.status === 'CLOSED') {
        this.failure.set(CLOSED_MESSAGE);
        return;
      }
      const base = toDraft(this.base());
      const newest = toDraft(story);
      if (isSameDraft(base, newest)) {
        // Nothing to compare: somebody accepted it, or archived it and back.
        await this.save(story.version);
        return;
      }
      this.draft.update((mine) => rebaseDraft(mine, base, newest));
      this.theirs.set(story);
    } catch (readError) {
      this.failure.set(
        readError instanceof HttpErrorResponse &&
          readError.status === HttpStatusCode.NotFound
          ? ARCHIVED_MESSAGE
          : 'Someone else changed this story. Your text is still here: try again.',
      );
    }
  }
}
