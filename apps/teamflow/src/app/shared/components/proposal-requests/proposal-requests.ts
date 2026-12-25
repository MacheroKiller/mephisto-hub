import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { Proposal, Story } from '../../../core/models/story.model';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { StoryService } from '../../../core/services/story/story.service';
import { focusFirst } from '../../../core/utils/focus-first.util';
import { ConfirmModal } from '../../modals/confirm/confirm.modal';
import { UndoRequestModal } from '../../modals/undo-request/undo-request.modal';

interface ProposalRequest extends Proposal {
  stories: Story[];
}

/** What assistants propose in a list, and the decisions about it. */
@Component({
  selector: 'app-proposal-requests',
  imports: [ConfirmModal, Icon, UndoRequestModal],
  templateUrl: './proposal-requests.html',
  styleUrl: './proposal-requests.scss',
})
export class ProposalRequests {
  private readonly injector = inject(Injector);
  private readonly storyService = inject(StoryService);
  private readonly list = inject(StoryListService);

  private readonly discardConfirm = viewChild.required(ConfirmModal);
  protected readonly undoModal = viewChild.required(UndoRequestModal);

  protected readonly discarding = signal<Story | null>(null);
  /** The request that is being accepted. */
  protected readonly accepting = signal<string | null>(null);

  /** Only those with several stories left: for one, its card is enough. */
  protected readonly requests = computed(() => {
    const requests = new Map<string, ProposalRequest>();
    for (const story of this.list.data()?.stories ?? []) {
      if (!story.proposal) continue;
      const { batchId } = story.proposal;
      const request = requests.get(batchId) ?? {
        ...story.proposal,
        stories: [],
      };
      requests.set(batchId, request);
      request.stories.push(story);
    }
    return [...requests.values()].filter(({ stories }) => stories.length > 1);
  });

  /** For screen readers, which do not see the cards come in. */
  protected readonly news = computed(() => {
    const arrivals = this.list.arrivals();
    const proposed = (this.list.data()?.stories ?? []).filter(
      (s) => s.proposal && arrivals.has(s.id),
    );
    const author = proposed[0]?.proposal?.author;
    if (!author) return '';
    return proposed.length === 1
      ? `${author} proposes ${proposed[0].title}`
      : `${author} proposes ${proposed.length} stories`;
  });

  async accept(story: Story): Promise<void> {
    try {
      this.list.apply(await firstValueFrom(this.storyService.accept(story.id)));
      this.focusLater(`story-${story.id}`, 'screen-title');
    } catch {
      this.fail(`Could not accept #${story.ref}. Try again.`);
    }
  }

  async discard(story: Story): Promise<void> {
    this.discarding.set(story);
    if (!(await this.discardConfirm().ask())) return;

    const stories = this.list.data()?.stories ?? [];
    const index = stories.findIndex((s) => s.id === story.id);
    const next = stories[index + 1] ?? stories[index - 1];
    try {
      await firstValueFrom(this.storyService.discard(story.id));
      this.list.remove(story.id);
      this.focusLater(`story-${next?.id}`, 'screen-title');
    } catch {
      this.fail(`Could not discard #${story.ref}. Try again.`);
    }
  }

  protected async acceptAll(request: ProposalRequest): Promise<void> {
    this.accepting.set(request.batchId);
    try {
      const { stories } = await firstValueFrom(
        this.storyService.acceptBatch(request.batchId),
      );
      stories.forEach((story) => this.list.apply(story));
      this.focusLater(`story-${request.stories[0].id}`, 'screen-title');
    } catch {
      this.fail('Could not accept the proposals. Try again.');
    } finally {
      this.accepting.set(null);
    }
  }

  private fail(text: string): void {
    this.list.notice.set({ text, isError: true });
    // Somebody else may have decided it first.
    this.list.refresh();
  }

  private focusLater(...ids: string[]): void {
    afterNextRender(() => focusFirst(...ids), { injector: this.injector });
  }
}
