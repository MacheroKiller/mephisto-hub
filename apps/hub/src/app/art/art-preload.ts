import { CHARACTER_FRAMES } from './art.config';
import { GENERATED_ART } from './art.generated';
import { CharacterId } from './art.model';
import { characterSources } from './character-sources';

/** Margen tras `load` para no competir con el pintado de la primera pantalla. */
const SETTLE_MS = 2000;

/**
 * Precarga con prioridad baja los personajes de las otras pantallas (mismas
 * URL que <app-character-art>) cuando la página ya cargó, pasó un margen y el
 * navegador queda libre. El fondo y el personaje de la ruta inicial los
 * precarga index.html.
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
