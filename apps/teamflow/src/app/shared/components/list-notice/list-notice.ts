import { Component, inject } from '@angular/core';
import { StoryListService } from '../../../core/services/story-list/story-list.service';
import { Toast } from '../toast/toast';

/** The last notice of a list of stories, until the user dismisses it. */
@Component({
  selector: 'app-list-notice',
  imports: [Toast],
  template: `@if (list.notice(); as notice) {
    <app-toast
      [attr.role]="notice.isError ? 'alert' : 'status'"
      [isError]="notice.isError"
      [canDismiss]="true"
      (dismissed)="list.notice.set(null)"
      >{{ notice.text }}</app-toast
    >
  }`,
})
export class ListNotice {
  protected readonly list = inject(StoryListService);
}
