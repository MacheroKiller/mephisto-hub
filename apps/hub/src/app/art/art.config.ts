// Framing for each character. Everything is relative (%, vh): replacing an
// original with a larger one and re-running `bun run hub:art` leaves the
// on-screen framing unchanged. Adjusting a framing = changing a value here.
import { CharacterId } from './art.model';
import { ScreenId } from '../core/screens';

export interface CharacterFrame {
  screen: ScreenId;
  /** Side of the screen the character sits on (the content takes the other). */
  side: 'right';
  /**
   * Desktop: character height as a % of the screen area (between the plates
   * and the HUD), and offset from the right and bottom edges in %.
   */
  height: string;
  right: string;
  bottom: string;
  /** Multiplier on `height`, for fine-tuning without touching the rest. */
  scale: number;
  /** Focus point (object-position) when the space is narrower. */
  focus: string;
  /** Tablet and mobile: height of the character above the content. */
  mobileHeight: string;
  mobileFocus: string;
  /** Width/height ratio of the placeholder silhouette when the image is missing. */
  fallbackAspect: number;
}

export const CHARACTER_FRAMES: Record<CharacterId, CharacterFrame> = {
  // Landscape and cropped at the right and bottom: anchored to that corner
  // so the coat's cut lines up with the screen edge.
  home: {
    screen: 'home',
    side: 'right',
    height: '100%',
    right: '0%',
    bottom: '0%',
    scale: 1,
    focus: '100% 100%',
    mobileHeight: '50vh',
    mobileFocus: '100% 0%',
    fallbackAspect: 0.86,
  },
  about: {
    screen: 'about',
    side: 'right',
    height: '100%',
    right: '4%',
    bottom: '0%',
    scale: 1,
    focus: '50% 100%',
    mobileHeight: '46vh',
    mobileFocus: '50% 0%',
    fallbackAspect: 0.67,
  },
  experience: {
    screen: 'experience',
    side: 'right',
    height: '100%',
    right: '6%',
    bottom: '0%',
    scale: 1,
    focus: '50% 100%',
    mobileHeight: '46vh',
    mobileFocus: '50% 0%',
    fallbackAspect: 0.49,
  },
  contact: {
    screen: 'contact',
    side: 'right',
    height: '100%',
    right: '4%',
    bottom: '0%',
    scale: 1,
    focus: '30% 100%',
    mobileHeight: '46vh',
    mobileFocus: '40% 0%',
    fallbackAspect: 0.59,
  },
};

/**
 * Approximate height of the desktop screen area: viewport minus plates and
 * HUD. Only used for `sizes` (to pick the right file).
 */
export const STAGE_HEIGHT = 'calc(100vh - 112px)';
