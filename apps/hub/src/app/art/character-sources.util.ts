import { DESKTOP_QUERY } from '../core/constants/breakpoints.constant';
import { STAGE_HEIGHT } from './art.config';
import { CharacterFrame, GeneratedImage } from './art.model';
import { artSrcset } from './art-srcset.util';

export interface CharacterSources {
  /** AVIF srcset, the format the preloads ask for. */
  avif: string;
  sizes: string;
}

/**
 * A character's AVIF srcset and sizes. The component passes `sizes` to
 * <app-art-picture>, which builds the same srcset; the preloads (art-preload.util
 * and the one hub:art writes into index.html) use both, so all of them
 * request exactly the same URLs.
 */
export function characterSources(
  image: GeneratedImage,
  frame: CharacterFrame,
): CharacterSources {
  const aspect = image.width / image.height;
  const desktopFraction = (parseFloat(frame.height) / 100) * frame.scale;
  const sizes =
    `${DESKTOP_QUERY} calc(${STAGE_HEIGHT} * ${round(desktopFraction * aspect)}), ` +
    `calc(${frame.mobileHeight} * ${round(aspect)})`;
  return { avif: artSrcset(image, 'avif'), sizes };
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
