import { CHARACTER_FRAMES } from './art.config';
import { GENERATED_ART } from './art.generated';
import { CharacterId } from './art.model';
import { characterSources } from './character-sources';

/** Delay after `load` so it does not compete with the first screen's paint. */
const SETTLE_MS = 2000;

/**
 * Preloads the other screens' characters at low priority (same URLs as
 * <app-character-art>) once the page has loaded, a delay has passed and the
 * browser is idle. index.html preloads the background and the initial
 * route's character.
 */
export function preloadOtherCharacters(current: string): void {
  const idle =
    window.requestIdleCallback ??
    ((callback: () => void) => window.setTimeout(callback, 0));

  const whenLoaded = (run: () => void) =>
    document.readyState === 'complete'
      ? run()
      : window.addEventListener('load', run, { once: true });

  whenLoaded(() => window.setTimeout(() => idle(() => {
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
  }), SETTLE_MS));
}
