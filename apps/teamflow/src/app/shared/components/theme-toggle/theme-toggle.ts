import { Component, inject } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ThemeService } from '../../../core/services/theme/theme.service';

@Component({
  selector: 'app-theme-toggle',
  imports: [Icon],
  template: `<button
    class="tf-icon-button"
    type="button"
    [attr.aria-label]="
      theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'
    "
    (click)="theme.toggle($event)"
  >
    <app-icon [name]="theme.isDark() ? 'light-mode' : 'dark-mode'" />
  </button>`,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);
}
