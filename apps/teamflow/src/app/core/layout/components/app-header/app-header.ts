import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { ThemeToggle } from '../../../../shared/components/theme-toggle/theme-toggle';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'app-header',
  imports: [
    Avatar,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    Icon,
    RouterLink,
    RouterLinkActive,
    ThemeToggle,
  ],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  private readonly userService = inject(UserService);
  protected readonly authService = inject(AuthService);

  /** Without it the header still works: only the initials are missing. */
  protected readonly me = computed(() =>
    this.userService.me.hasValue() ? this.userService.me.value() : undefined,
  );
}
