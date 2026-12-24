import { Component, computed, input } from '@angular/core';
import { ICON_PATHS, IconName } from './icon-paths.constant';

/**
 * Inline SVG icon, always decorative (aria-hidden). The accessible name goes
 * on the button or link that contains it. It takes the text colour
 * (currentColor).
 */
@Component({
  selector: 'app-icon',
  template: `<svg class="icon__svg" viewBox="0 0 24 24" focusable="false"><path [attr.d]="path()" /></svg>`,
  styleUrl: './icon.component.scss',
  host: {
    class: 'icon',
    'aria-hidden': 'true',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
})
export class IconComponent {
  readonly name = input.required<IconName>();
  /** Side in px (24 by default). If it varies by width or state, set it in SCSS. */
  readonly size = input<number>();

  protected readonly path = computed(() => ICON_PATHS[this.name()]);
}
