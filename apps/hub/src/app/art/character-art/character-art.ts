import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { CHARACTER_FRAMES } from '../art.config';
import { GENERATED_ART } from '../art.generated';
import { CharacterId } from '../art.model';
import { characterSources } from '../character-sources';

/**
 * Personaje de una pantalla. Decorativo (`alt=""`). Si aún no existe la
 * imagen generada, muestra una silueta del mismo encuadre.
 */
@Component({
  selector: 'app-character-art',
  templateUrl: './character-art.html',
  styleUrl: './character-art.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[style.--art-height]': 'frame().height',
    '[style.--art-right]': 'frame().right',
    '[style.--art-bottom]': 'frame().bottom',
    '[style.--art-scale]': 'frame().scale',
    '[style.--art-focus]': 'frame().focus',
    '[style.--art-mobile-height]': 'frame().mobileHeight',
    '[style.--art-mobile-focus]': 'frame().mobileFocus',
  },
})
export class CharacterArt {
  readonly character = input.required<CharacterId>();
  /** Alta prioridad para el personaje de la pantalla inicial (LCP). */
  readonly priority = input(false);

  protected readonly frame = computed(() => CHARACTER_FRAMES[this.character()]);

  protected readonly sources = computed(() => {
    const image = GENERATED_ART.characters[this.character()];
    return image ? characterSources(image, this.frame()) : null;
  });

  protected readonly fallbackViewBox = computed(
    () => `0 0 100 ${Math.round(100 / this.frame().fallbackAspect)}`,
  );
}
