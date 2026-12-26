import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Icon, IconName } from '@mephisto-hub/design-system-ui';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { ThemeToggle } from '../../../../shared/components/theme-toggle/theme-toggle';
import { Toast } from '../../../../shared/components/toast/toast';
import {
  AuthService,
  PasswordChange,
} from '../../../services/auth/auth.service';
import { EmailService } from '../../../services/email/email.service';
import { UserService } from '../../../services/user/user.service';
import { ChangePasswordModal } from './modals/change-password/change-password.modal';

const LINKS: { path: string; label: string; icon: IconName }[] = [
  { path: '/', label: 'Board', icon: 'view-kanban' },
  { path: '/backlog', label: 'Backlog', icon: 'list' },
  { path: '/sprints', label: 'Sprints', icon: 'flag' },
];

@Component({
  selector: 'app-header',
  imports: [
    Avatar,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    ChangePasswordModal,
    Icon,
    RouterLink,
    ThemeToggle,
    Toast,
  ],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  protected readonly authService = inject(AuthService);

  readonly emailRequested = output();

  protected readonly links = LINKS;
  /** Null while it is not known, and on a server without email. */
  protected readonly canHaveEmail = inject(EmailService).current;

  /**
   * A story opened over a list keeps the link of that list active. Null in a
   * screen that is not in the navigation.
   */
  protected readonly activePath = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl?.toString();
    if (url?.startsWith('/tokens') || url?.startsWith('/members')) return null;
    if (url?.startsWith('/sprints')) return '/sprints';
    return url?.startsWith('/backlog') ? '/backlog' : '/';
  });

  /** Without it the header still works: only the initials are missing. */
  protected readonly me = computed(() =>
    this.userService.me.hasValue() ? this.userService.me.value() : undefined,
  );

  protected readonly isChangingPassword = signal(false);
  protected readonly notice = signal<string | null>(null);

  protected openTokens(): void {
    this.router.navigateByUrl('/tokens');
  }

  protected startPasswordChange(): void {
    this.notice.set(null);
    this.isChangingPassword.set(true);
  }

  protected onPasswordChanged({ revokeTokens }: PasswordChange): void {
    this.notice.set(
      revokeTokens
        ? 'Password changed. Your other sessions are closed and your tokens, revoked.'
        : 'Password changed. Your other sessions are closed.',
    );
  }
}
