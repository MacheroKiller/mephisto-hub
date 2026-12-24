import { Component, computed, input } from '@angular/core';
import { CHARACTER_FRAMES } from '../../art.config';
import { GENERATED_ART } from '../../art.generated';
import { CharacterId } from '../../art.model';
import { characterSources } from '../../character-sources.util';
import { ArtPictureComponent } from '../../../shared/components/art-picture/art-picture.component';

/**
 * A screen's character. Decorative (`alt=""`). If the generated image does
 * not exist yet, it shows a silhouette with the same framing.
 */
@Component({
  selector: 'app-character-art',
  templateUrl: './character-art.component.html',
  styleUrl: './character-art.component.scss',
  imports: [ArtPictureComponent],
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
export class CharacterArtComponent {
  readonly character = input.required<CharacterId>();
  /** High priority for the initial screen's character (LCP). */
  readonly priority = input(false);

  protected readonly frame = computed(() => CHARACTER_FRAMES[this.character()]);

  protected readonly art = computed(() => {
    const image = GENERATED_ART.characters[this.character()];
    return image ? { image, sizes: characterSources(image, this.frame()).sizes } : null;
  });

  protected readonly fallbackViewBox = computed(
    () => `0 0 100 ${Math.round(100 / this.frame().fallbackAspect)}`,
  );
}
