import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS, IconName } from './icon.paths';

/**
 * Icono SVG en línea: siempre decorativo (aria-hidden). El nombre accesible
 * va en el botón o enlace que lo contiene. Toma el color del texto
 * (currentColor) y el tamaño del host, que fija quien lo usa.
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
