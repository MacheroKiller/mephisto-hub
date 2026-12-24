import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrentScreenService } from '../../../core/services/current-screen.service';

/** Top plates: brand (link to Home) and role. */
@Component({
  selector: 'app-top-plates',
  imports: [RouterLink],
  template: `
    <a class="top-plates__brand" routerLink="/">
      PORTFOLIO <span class="top-plates__slash" aria-hidden="true">//</span> MEPHISTO
    </a>
    <span class="top-plates__role">SOFTWARE DEVELOPER · BUCARAMANGA</span>
  `,
  styleUrl: './top-plates.component.scss',
  host: { class: 'top-plates', '[class.top-plates--home]': 'isHome()' },
})
export class TopPlatesComponent {
  private readonly screens = inject(CurrentScreenService);
  protected readonly isHome = computed(() => this.screens.current() === 'home');
}
