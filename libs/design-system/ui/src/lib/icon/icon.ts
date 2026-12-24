import { Component, computed, inject, input } from '@angular/core';
import { IconDefinition, IconName } from './icon.model';
import { ICONS } from './icon.provider';

const MATERIAL_SYMBOLS_VIEW_BOX = '0 -960 960 960';

/**
 * Inline SVG icon, always decorative (aria-hidden). The accessible name goes
 * on the button or link that contains it. It takes the text colour
 * (currentColor). The icons come from `provideIcons()`, already in the bundle,
 * so they paint together with the text around them.
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector -- every app already writes app-icon
  selector: 'app-icon',
  template: `<svg class="icon__svg" [attr.viewBox]="viewBox()" focusable="false"><path [attr.d]="icon().path" /></svg>`,
  styleUrl: './icon.scss',
  host: {
    class: 'icon',
    'aria-hidden': 'true',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
})
export class Icon {
  private readonly icons = inject(ICONS);

  readonly name = input.required<IconName>();
  /** Side in px (24 by default). If it varies by width or state, set it in SCSS. */
  readonly size = input<number>();

  protected readonly icon = computed<IconDefinition>(() => {
    const icon = this.icons[this.name()];
    if (!icon) throw new Error(`Icon "${this.name()}" is not registered`);
    return icon;
  });

  protected readonly viewBox = computed(
    () => this.icon().viewBox ?? MATERIAL_SYMBOLS_VIEW_BOX,
  );
}
