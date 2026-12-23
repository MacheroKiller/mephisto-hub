import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS, IconName } from './icon.paths';

/**
 * Inline SVG icon, always decorative (aria-hidden). The accessible name goes
 * on the button or link that contains it. It takes the text colour
 * (currentColor) and the host size, which the user sets.
 */
@Component({
  selector: 'app-icon',
  template: `<svg class="icon__svg" viewBox="0 0 24 24" focusable="false"><path [attr.d]="path()" /></svg>`,
  styleUrl: './icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'icon', 'aria-hidden': 'true' },
})
export class Icon {
  readonly name = input.required<IconName>();

  protected readonly path = computed(() => ICON_PATHS[this.name()]);
}
