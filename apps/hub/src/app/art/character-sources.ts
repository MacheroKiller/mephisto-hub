import { CharacterFrame, STAGE_HEIGHT } from './art.config';
import { GeneratedImage, artSrc, artSrcset } from './art.model';

export interface CharacterSources {
  avif: string;
  webp: string;
  src: string;
  sizes: string;
  width: number;
  height: number;
}

/**
 * A character's srcset and sizes. Used by the component and by the
 * background preload, so both request exactly the same URLs.
 */
export function characterSources(
  image: GeneratedImage,
  frame: CharacterFrame,
): CharacterSources {
  const aspect = image.width / image.height;
  const desktopFraction = (parseFloat(frame.height) / 100) * frame.scale;
  const sizes =
    `(min-width: 1024px) calc(${STAGE_HEIGHT} * ${round(desktopFraction * aspect)}), ` +
    `calc(${frame.mobileHeight} * ${round(aspect)})`;
  return {
    avif: artSrcset(image, 'avif'),
    webp: artSrcset(image, 'webp'),
    src: artSrc(image, 'webp'),
    sizes,
    width: image.width,
    height: image.height,
  };
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
