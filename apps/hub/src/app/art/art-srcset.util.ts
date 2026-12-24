import { GeneratedImage } from './art.model';

/** srcset of a generated image in the requested format. */
export function artSrcset(image: GeneratedImage, format: 'avif' | 'webp'): string {
  return image.widths
    .map((w) => `${image.base}-${w}.${format}?v=${image.hash} ${w}w`)
    .join(', ');
}

/** URL of the largest width, for the fallback `src`. */
export function artSrc(image: GeneratedImage, format: 'avif' | 'webp'): string {
  const widest = image.widths[image.widths.length - 1];
  return `${image.base}-${widest}.${format}?v=${image.hash}`;
}
