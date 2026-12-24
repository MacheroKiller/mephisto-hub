import { CHARACTER_FRAMES } from './art.config';
import { GENERATED_ART } from './art.generated';
import { CharacterId } from './art.model';
import { runWhenIdle } from '../core/utils/run-when-idle.util';
import { characterSources } from './character-sources.util';

/**
 * Preloads the other screens' characters at low priority (same URLs as
 * <app-character-art>) once the page has loaded, a delay has passed and the
 * browser is idle. index.html preloads the background and the initial
 * route's character.
 */
export function preloadOtherCharacters(current: string): void {
  runWhenIdle(() => {
    for (const [id, frame] of Object.entries(CHARACTER_FRAMES)) {
      const image = GENERATED_ART.characters[id as CharacterId];
      if (!image || frame.screen === current) continue;
      const sources = characterSources(image, frame);
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.type = 'image/avif';
      link.setAttribute('fetchpriority', 'low');
      link.setAttribute('imagesrcset', sources.avif);
      link.setAttribute('imagesizes', sources.sizes);
      document.head.appendChild(link);
    }
  });
}
