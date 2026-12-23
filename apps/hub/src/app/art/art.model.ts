// Tipos de las imágenes que genera `bun run hub:art` (ver art.generated.ts).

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
