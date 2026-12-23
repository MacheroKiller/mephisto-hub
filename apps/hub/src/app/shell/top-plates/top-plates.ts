import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Top plates: brand (link to Home) and role. */
@Component({
  selector: 'app-top-plates',
  imports: [RouterLink],
  template: `
    <a class="plates__brand" routerLink="/">
      PORTFOLIO <span class="plates__slash" aria-hidden="true">//</span> MEPHISTO
    </a>
    <span class="plates__role">{{ role() }}</span>
  `,
  styleUrl: './top-plates.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'plates' },
})
export class TopPlates {
  readonly role = input('SOFTWARE DEVELOPER · BUCARAMANGA');
}
