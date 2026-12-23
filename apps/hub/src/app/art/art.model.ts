// Tipos de las imágenes que genera `bun run hub:art` (ver art.generated.ts).

/**
 * `sizes` del fondo. Lo usan <app-background-layer> y la precarga que el
 * script escribe en index.html: deben ser idénticos para no descargarlo dos
 * veces. En tablet y móvil el fondo se ve muy recortado y bajo el oscurecido,
 * así que basta una versión menor.
 */
export const BACKGROUND_SIZES = '(max-width: 1023px) 80vh, (max-aspect-ratio: 16/9) 178vh, 100vw';

export type CharacterId = 'home' | 'about' | 'experience' | 'contact';

/** Una imagen procesada y los anchos en que se publicó. */
export interface GeneratedImage {
  /** Ruta base dentro de public/, sin ancho ni extensión. */
  base: string;
  width: number;
  height: number;
  widths: number[];
  /** Hash del contenido: se añade como ?v= para invalidar la caché. */
  hash: string;
}

export interface GeneratedArt {
  background: GeneratedImage | null;
  characters: Partial<Record<CharacterId, GeneratedImage>>;
  projects: Record<string, GeneratedImage>;
}

/** srcset de una imagen generada en el formato pedido. */
export function artSrcset(image: GeneratedImage, format: 'avif' | 'webp'): string {
  return image.widths
    .map((w) => `${image.base}-${w}.${format}?v=${image.hash} ${w}w`)
    .join(', ');
}

/** URL del ancho mayor, para el `src` de respaldo. */
export function artSrc(image: GeneratedImage, format: 'avif' | 'webp'): string {
  const widest = image.widths[image.widths.length - 1];
  return `${image.base}-${widest}.${format}?v=${image.hash}`;
}
