import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { COLUMNS } from '../../../../core/constants/columns.constant';
import {
  ReportStory,
  SprintReport,
} from '../../../../core/models/sprint.model';
import { StoryListService } from '../../../../core/services/story-list/story-list.service';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { Progress } from '../../../../shared/components/progress/progress';

/** What a sprint has done, who did it, and what is left. */
@Component({
  selector: 'app-sprint-report',
  imports: [Avatar, Progress, RouterLink],
  templateUrl: './sprint-report.html',
  styleUrl: './sprint-report.scss',
})
export class SprintReportView {
  protected readonly list = inject(StoryListService);

  readonly report = input.required<SprintReport>();

  protected readonly isClosed = computed(
    () => this.report().sprint.status === 'CLOSED',
  );

  protected readonly groups = computed(() => {
    const { done, pending } = this.report();
    return [
      {
        id: 'report-pending',
        title: 'Not done',
        stories: pending.map((story) => this.toRow(story)),
        empty: this.isClosed()
          ? 'Nothing was left. The sprint finished everything.'
          : 'Nothing is left to do.',
      },
      {
        id: 'report-done',
        title: 'Done',
        stories: done.map((story) => this.toRow(story)),
        empty: this.isClosed()
          ? 'No story was done in this sprint.'
          : 'No story is done yet.',
      },
    ];
  });

  private readonly people = computed(
    () =>
      new Map(
        this.report().byAssignee.flatMap(({ assignee }) =>
          assignee ? [[assignee.id, assignee] as const] : [],
        ),
      ),
  );

  private toRow(story: ReportStory) {
    return {
      ...story,
      url: this.list.storyUrl(story.id),
      column: COLUMNS.find((c) => c.status === story.status)?.label,
      assignee: this.people().get(story.assigneeId ?? 0),
    };
  }
}
