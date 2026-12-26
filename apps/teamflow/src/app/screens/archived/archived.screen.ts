import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { Notice } from '../../core/models/notice.model';
import { Story } from '../../core/models/story.model';
import { countStories } from '../../core/utils/count-stories.util';
import { focusFirst } from '../../core/utils/focus-first.util';
import { NoProjects } from '../../shared/components/no-projects/no-projects';
import { Problem } from '../../shared/components/problem/problem';
import { Toast } from '../../shared/components/toast/toast';
import { ArchivedRow } from './components/archived-row/archived-row';
import { ArchivedService } from './services/archived/archived.service';

@Component({
  selector: 'app-archived',
  imports: [ArchivedRow, Icon, NoProjects, Problem, RouterLink, Toast],
  providers: [ArchivedService],
  templateUrl: './archived.screen.html',
  styleUrl: './archived.screen.scss',
})
export class ArchivedScreen {
  private readonly injector = inject(Injector);
  protected readonly archived = inject(ArchivedService);

  protected readonly notice = signal<Notice | null>(null);
  protected readonly skeletonRows = Array(3);

  protected readonly note = computed(() => {
    const count = this.archived.data()?.totalItems;
    if (count === undefined) return null;
    return `${this.archived.project()?.name} · ${countStories(count)}`;
  });

  protected async onRestore(story: Story): Promise<void> {
    this.notice.set(null);
    const stories = this.archived.data()?.items ?? [];
    const index = stories.indexOf(story);
    const next = stories[index + 1] ?? stories[index - 1];
    try {
      const { sprintId } = await this.archived.restore(story);
      const place = sprintId === null ? 'in the backlog' : 'in its sprint';
      this.notice.set({
        text: `#${story.ref} is back ${place}`,
        isError: false,
      });
      // The row disappears, so the focus goes to the next one.
      afterNextRender(() => focusFirst(`restore-${next?.id}`, 'screen-title'), {
        injector: this.injector,
      });
    } catch {
      this.notice.set({
        text: `Could not restore #${story.ref}. Try again.`,
        isError: true,
      });
    }
  }
}
