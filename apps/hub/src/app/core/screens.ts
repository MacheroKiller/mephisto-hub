// Settings for each Hub screen: route, menu label, kicker, and where the
// background's outline star sits.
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

export const SCREENS: Record<ScreenId, ScreenConfig> = {
  home: {
    id: 'home',
    path: '/',
    label: 'HOME',
    kicker: '',
    star: { x: 66, y: 40, scale: 1, rotate: '-8deg' },
  },
  about: {
    id: 'about',
    path: '/about',
    label: 'ABOUT',
    kicker: 'PROFILE // 001',
    star: { x: 70, y: 42, scale: 1.05, rotate: '6deg' },
  },
  experience: {
    id: 'experience',
    path: '/experience',
    label: 'EXPERIENCE',
    kicker: 'RECORD // 002',
    star: { x: 64, y: 38, scale: 0.95, rotate: '-14deg' },
  },
  registry: {
    id: 'registry',
    path: '/registry',
    label: 'REGISTRY',
    kicker: 'REGISTRY // 003',
    star: { x: 50, y: 40, scale: 1, rotate: '0deg' },
  },
  contact: {
    id: 'contact',
    path: '/contact',
    label: 'CONTACT',
    kicker: 'CONTACT // 004',
    star: { x: 68, y: 44, scale: 1, rotate: '12deg' },
  },
};

/** Home menu options, in order. */
export const MENU_SCREENS: ScreenId[] = [
  'about',
  'experience',
  'registry',
  'contact',
];

/** Screen for a URL (without query or fragment). */
export function screenFromPath(path: string): ScreenId {
  const segment = path.split(/[?#]/)[0].split('/').filter(Boolean)[0] ?? '';
  const match = MENU_SCREENS.find((id) => SCREENS[id].path === `/${segment}`);
  return match ?? 'home';
}
