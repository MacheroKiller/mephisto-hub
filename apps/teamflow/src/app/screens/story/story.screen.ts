import {
  HttpErrorResponse,
  httpResource,
  HttpStatusCode,
} from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { COLUMNS } from '../../core/constants/columns.constant';
import { CanLeave } from '../../core/guards/unsaved-changes.guard';
import { StoryDetail } from '../../core/models/project-stories.model';
import { Story, StoryStatus } from '../../core/models/story.model';
import { ProjectService } from '../../core/services/project/project.service';
import { StoryListService } from '../../core/services/story-list/story-list.service';
import { StoryService } from '../../core/services/story/story.service';
import { focusFirst } from '../../core/utils/focus-first.util';
import { formatMoment } from '../../core/utils/format-date.util';
import { Avatar } from '../../shared/components/avatar/avatar';
import { ConfirmModal } from '../../shared/modals/confirm/confirm.modal';
import { StoryHistory } from './components/story-history/story-history';
import { StoryEditForm } from './components/story-edit-form/story-edit-form';

/** One story, over the list it was opened from. Closing it goes back there. */
@Component({
  selector: 'app-story',
  imports: [Avatar, ConfirmModal, Icon, StoryEditForm, StoryHistory],
  templateUrl: './story.screen.html',
  styleUrl: './story.screen.scss',
  host: {
    '(keydown.escape)': 'onEscape($event)',
    '(window:beforeunload)': 'onUnload($event)',
  },
})
export class StoryScreen implements CanLeave {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly injector = inject(Injector);
  private readonly projectService = inject(ProjectService);
  private readonly storyService = inject(StoryService);
  private readonly list = inject(StoryListService);

  /** From the route. */
  readonly storyId = input.required<string>();
  /** From the address: `true` opens the form at once. */
  readonly edit = input<string>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly editForm = viewChild(StoryEditForm);
  private readonly archiveConfirm =
    viewChild.required<ConfirmModal>('archiveConfirm');
  private readonly rejectConfirm =
    viewChild.required<ConfirmModal>('rejectConfirm');
  private readonly discardConfirm =
    viewChild.required<ConfirmModal>('discardConfirm');

  protected readonly columns = COLUMNS;
  protected readonly isEditing = linkedSignal(() => this.edit() === 'true');
  /** Somebody changed it while the form was open, which must not notice. */
  private isOutdated = false;
  protected readonly isMoving = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected readonly resource = httpResource<StoryDetail>(() =>
    this.storyService.detailUrl(encodeURIComponent(this.storyId())),
  );
  protected readonly detail = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );

  /** 400 when the address does not even have a number. */
  protected readonly isMissing = computed(() => {
    const error = this.resource.error();
    return (
      error instanceof HttpErrorResponse &&
      (error.status === HttpStatusCode.NotFound ||
        error.status === HttpStatusCode.BadRequest)
    );
  });

  /** What happened in a finished sprint does not change. */
  protected readonly isClosed = computed(
    () => this.detail()?.storySprint?.status === 'CLOSED',
  );
  protected readonly plannedSprints = computed(
    () =>
      this.detail()?.openSprints.filter((s) => s.status === 'PLANNED') ?? [],
  );
  /** Its column, or the id of the planned sprint that has it. */
  protected readonly place = computed<
    StoryStatus | number | 'BACKLOG' | undefined
  >(() => {
    const detail = this.detail();
    if (!detail) return undefined;
    const { status, sprintId } = detail.story;
    if (sprintId === null) return 'BACKLOG';
    return sprintId === detail.sprint?.id ? status : sprintId;
  });
  protected readonly assignee = computed(() => {
    const detail = this.detail();
    return detail?.members.find((m) => m.id === detail.story.assigneeId);
  });
  /** Who proposes it, while it is a proposal. */
  protected readonly proposer = computed(() => {
    const detail = this.detail();
    const proposal = detail?.story.proposal;
    if (!proposal) return null;
    const owner = detail.members.find((m) => m.id === proposal.userId);
    return owner
      ? `${proposal.author}, for ${owner.displayName}`
      : proposal.author;
  });
  protected readonly createdAt = computed(() =>
    formatMoment(this.detail()?.story.createdAt ?? ''),
  );
  protected readonly updatedAt = computed(() =>
    formatMoment(this.detail()?.story.updatedAt ?? ''),
  );

  protected readonly hasChanges = computed(
    () => this.editForm()?.hasChanges() ?? false,
  );

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());

    effect(() => {
      const detail = this.detail();
      if (!detail) return;
      const { ref, title } = detail.story;
      this.title.setTitle(`#${ref} ${title} · TeamFlow`);
      // A link can open a story of another project: the list follows it.
      untracked(() => {
        if (this.projectService.current()?.id !== detail.project.id) {
          this.projectService.select(detail.project.id);
        }
      });
    });

    this.list.liveChanges.pipe(takeUntilDestroyed()).subscribe((change) => {
      const isHere =
        change.storyId === null || change.storyId === Number(this.storyId());
      if (!isHere) return;
      if (this.isEditing()) this.isOutdated = true;
      else this.resource.reload();
    });

    inject(DestroyRef).onDestroy(() => {
      const id = `story-${this.storyId()}`;
      // Once the dialog is gone; before, the page behind cannot take the focus.
      queueMicrotask(() => focusFirst(id, 'screen-title'));
    });
  }

  canLeave(): boolean | Promise<boolean> {
    return this.hasChanges() ? this.discardConfirm().ask() : true;
  }

  protected async leave(): Promise<void> {
    const dialog = this.dialog().nativeElement;
    const hasLeft = await this.router.navigateByUrl(this.list.homeUrl(), {
      replaceUrl: true,
    });
    // The browser can close it on its own, even if the user decides to stay.
    if (!hasLeft && dialog.isConnected && !dialog.open) dialog.showModal();
  }

  /**
   * With unsaved changes the browser must not close the dialog: one Escape can
   * close both this dialog and the question over it.
   */
  protected onEscape(event: Event): void {
    const isHere = this.dialog().nativeElement.contains(event.target as Node);
    if (!isHere || !this.hasChanges()) return;
    event.preventDefault();
    this.leave();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.leave();
  }

  protected onUnload(event: Event): void {
    if (this.hasChanges()) event.preventDefault();
  }

  protected startEditing(): void {
    if (this.resource.isLoading()) {
      // An answer on its way would replace what is being written.
      this.resource.update((detail) => detail && { ...detail });
      this.isOutdated = true;
    }
    this.isEditing.set(true);
  }

  protected onSaved(story: Story): void {
    this.show(story);
    this.closeForm();
  }

  protected async stopEditing(): Promise<void> {
    if (await this.canLeave()) this.closeForm();
  }

  protected async onPlaceChange(event: Event): Promise<void> {
    const detail = this.detail();
    if (!detail) return;
    const select = event.target as HTMLSelectElement;
    const column = COLUMNS.find((c) => c.status === select.value);
    const outside = select.value === 'BACKLOG' ? null : Number(select.value);

    this.failure.set(null);
    this.isMoving.set(true);
    try {
      this.show(
        await firstValueFrom(
          this.storyService.place(
            detail.story.id,
            column ? (detail.sprint?.id ?? null) : outside,
            column?.status ?? 'TODO',
          ),
        ),
      );
    } catch {
      select.value = String(this.place() ?? '');
      this.failure.set('Could not move the story. Try again.');
    } finally {
      this.isMoving.set(false);
    }
  }

  protected async accept(): Promise<void> {
    const story = this.detail()?.story;
    if (!story) return;
    this.failure.set(null);
    try {
      this.show(await firstValueFrom(this.storyService.accept(story.id)));
      this.focusLater('story-edit');
    } catch {
      this.failure.set('Could not accept the proposal. Try again.');
    }
  }

  protected async reject(): Promise<void> {
    const story = this.detail()?.story;
    if (!story || !(await this.rejectConfirm().ask())) return;

    this.failure.set(null);
    try {
      await firstValueFrom(this.storyService.discard(story.id));
      this.list.remove(story.id);
      await this.leave();
    } catch {
      this.failure.set('Could not discard the proposal. Try again.');
      this.resource.reload();
    }
  }

  protected async archive(): Promise<void> {
    const story = this.detail()?.story;
    if (!story || !(await this.archiveConfirm().ask())) return;

    this.failure.set(null);
    try {
      await firstValueFrom(this.storyService.archive(story.id));
      this.list.remove(story.id);
      this.list.notice.set({
        text: `#${story.ref} was archived`,
        isError: false,
      });
      await this.leave();
    } catch {
      this.failure.set('Could not archive the story. Try again.');
    }
  }

  /** The new version, here and in the list behind. */
  private show(story: Story): void {
    this.resource.update((detail) => {
      if (!detail) return detail;
      const storySprint =
        detail.openSprints.find((s) => s.id === story.sprintId) ?? null;
      return { ...detail, story, storySprint };
    });
    this.list.apply(story);
  }

  private closeForm(): void {
    this.isEditing.set(false);
    if (this.isOutdated) this.resource.reload();
    this.isOutdated = false;
    this.focusLater('story-edit');
  }

  private focusLater(id: string): void {
    afterNextRender(() => focusFirst(id), { injector: this.injector });
  }
}
