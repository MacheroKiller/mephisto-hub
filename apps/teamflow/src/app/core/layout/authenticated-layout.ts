import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Navbar, NavLink } from '@mephisto-hub/design-system-ui';
import { AuthService } from '../auth/service/auth.service';

const TEAMFLOW_LINKS: NavLink[] = [{ label: 'BOARD', href: '/' }];

@Component({
  selector: 'app-authenticated-layout',
  imports: [RouterOutlet, Navbar, MatButtonModule],
  template: `<div class="layout__header">
      <app-navbar [links]="links" homeLabel="TeamFlow - home"></app-navbar>
      <button
        class="layout__logout"
        mat-button
        type="button"
        (click)="authService.logout()"
      >
        Log out
      </button>
    </div>
    <router-outlet></router-outlet> `,
  styleUrl: './authenticated-layout.scss',
})
export class AuthenticatedLayout {
  protected readonly authService = inject(AuthService);

  protected readonly links = TEAMFLOW_LINKS;
}
