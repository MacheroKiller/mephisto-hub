export type ScreenId = 'home' | 'about' | 'experience' | 'registry' | 'contact';

/**
 * Star centre in percent of the background illustration (as cropped by
 * object-fit: cover), so it stays in the free red band between the stripes
 * and the skyline at any viewport shape.
 */
export interface StarPlacement {
  x: number;
  y: number;
  scale: number;
  rotate: string;
}

export interface ScreenConfig {
  id: ScreenId;
  path: string;
  label: string;
  kicker: string;
  star: StarPlacement;
}
