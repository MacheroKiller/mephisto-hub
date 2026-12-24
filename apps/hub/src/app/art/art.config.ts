// Framing for each character. Everything is relative (%, vh): replacing an
// original with a larger one and re-running `bun run hub:art` leaves the
// on-screen framing unchanged. Adjusting a framing = changing a value here.
import { CharacterFrame, CharacterId } from './art.model';

export const CHARACTER_FRAMES: Record<CharacterId, CharacterFrame> = {
  // Landscape and cropped at the right and bottom: anchored to that corner
  // so the coat's cut lines up with the screen edge.
  home: {
    screen: 'home',
    height: '100%',
    right: '0%',
    bottom: '0%',
    scale: 1,
    focus: '100% 100%',
    mobileHeight: '34vh',
    mobileFocus: '100% 0%',
    fallbackAspect: 0.86,
  },
  about: {
    screen: 'about',
    height: '100%',
    right: '4%',
    bottom: '0%',
    scale: 1,
    focus: '50% 100%',
    mobileHeight: '34vh',
    mobileFocus: '50% 0%',
    fallbackAspect: 0.67,
  },
  experience: {
    screen: 'experience',
    height: '100%',
    right: '6%',
    bottom: '0%',
    scale: 1,
    focus: '50% 100%',
    mobileHeight: '34vh',
    mobileFocus: '50% 0%',
    fallbackAspect: 0.49,
  },
  contact: {
    screen: 'contact',
    height: '100%',
    right: '4%',
    bottom: '0%',
    scale: 1,
    focus: '30% 100%',
    mobileHeight: '34vh',
    mobileFocus: '40% 0%',
    fallbackAspect: 0.59,
  },
};

/**
 * Approximate height of the desktop screen area: viewport minus plates and
 * HUD. Only used for `sizes` (to pick the right file).
 */
export const STAGE_HEIGHT = 'calc(100vh - 112px)';

/**
 * Background `sizes`. Used by <app-background-layer> and by the preload the
 * script writes into index.html: they must be identical so it is not
 * downloaded twice. On tablet and mobile the background is heavily cropped, so
 * a smaller file is enough.
 */
export const BACKGROUND_SIZES = '(max-width: 1023px) 80vh, (max-aspect-ratio: 16/9) 178vh, 100vw';
