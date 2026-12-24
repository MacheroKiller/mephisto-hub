import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScreenService } from '../../core/screen.service';

/** Top plates: brand (link to Home) and role. */
@Component({
  selector: 'app-top-plates',
  imports: [RouterLink],
  template: `
    <a class="plates__brand" routerLink="/">
      PORTFOLIO <span class="plates__slash" aria-hidden="true">//</span> MEPHISTO
    </a>
    <span class="plates__role">SOFTWARE DEVELOPER · BUCARAMANGA</span>
  `,
  styleUrl: './top-plates.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'plates', '[class.plates--home]': 'isHome()' },
})
export class TopPlates {
  private readonly screens = inject(ScreenService);
  protected readonly isHome = computed(() => this.screens.current() === 'home');
}
