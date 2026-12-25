import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Icon, IconName } from '@mephisto-hub/design-system-ui';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { ThemeToggle } from '../../../../shared/components/theme-toggle/theme-toggle';
import { AuthService } from '../../../services/auth/auth.service';
import { UserService } from '../../../services/user/user.service';

const LINKS: { path: string; label: string; icon: IconName }[] = [
  { path: '/', label: 'Board', icon: 'view-kanban' },
  { path: '/backlog', label: 'Backlog', icon: 'list' },
  { path: '/sprints', label: 'Sprints', icon: 'sprint' },
];

@Component({
  selector: 'app-header',
  imports: [
    Avatar,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    Icon,
    RouterLink,
    ThemeToggle,
  ],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  protected readonly authService = inject(AuthService);

  protected readonly links = LINKS;

  /**
   * A story opened over a list keeps the link of that list active. Null in a
   * screen that is not in the navigation.
   */
  protected readonly activePath = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl?.toString();
    if (url?.startsWith('/tokens')) return null;
    if (url?.startsWith('/sprints')) return '/sprints';
    return url?.startsWith('/backlog') ? '/backlog' : '/';
  });

  /** Without it the header still works: only the initials are missing. */
  protected readonly me = computed(() =>
    this.userService.me.hasValue() ? this.userService.me.value() : undefined,
  );

  protected openTokens(): void {
    this.router.navigateByUrl('/tokens');
  }
}
