import { Component } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

/** The page of who is not in yet: the name of the app and a form. */
@Component({
  selector: 'app-entry-page',
  imports: [Icon, ThemeToggle],
  template: `<app-theme-toggle class="entry-page__theme" />
    <main class="entry-page">
      <div class="entry-page__card">
        <h1 class="entry-page__title">
          <app-icon class="entry-page__logo" name="grid-view" />
          TEAMFLOW
        </h1>
        <ng-content />
      </div>
    </main>`,
  styleUrl: './entry-page.scss',
})
export class EntryPage {}
