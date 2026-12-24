// Types for the images that `bun run hub:art` generates (see art.generated.ts) and for
// how they are framed on screen (see art.config.ts).
import { ScreenId } from '../core/models/screen.model';

export type CharacterId = 'home' | 'about' | 'experience' | 'contact';

/** A processed image and the widths it was published at. */
export interface GeneratedImage {
  /** Base path inside public/, without width or extension. */
  base: string;
  width: number;
  height: number;
  widths: number[];
  /** Content hash, appended as ?v= to bust the cache. */
  hash: string;
}

export interface GeneratedArt {
  background: GeneratedImage | null;
  characters: Partial<Record<CharacterId, GeneratedImage>>;
  projects: Record<string, GeneratedImage>;
}

export interface CharacterFrame {
  screen: ScreenId;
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
