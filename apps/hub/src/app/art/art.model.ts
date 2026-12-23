// Types for the images that `bun run hub:art` generates (see art.generated.ts).

/**
 * Background `sizes`. Used by <app-background-layer> and by the preload the
 * script writes into index.html: they must be identical so it is not
 * downloaded twice. On tablet and mobile the background is heavily cropped and
 * under the scrim, so a smaller file is enough.
 */
export const BACKGROUND_SIZES = '(max-width: 1023px) 80vh, (max-aspect-ratio: 16/9) 178vh, 100vw';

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
