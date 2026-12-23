// Settings for each Hub screen: route, menu label, kicker, and how the shared
// background is arranged (star and scrim).
export type ScreenId = 'home' | 'about' | 'experience' | 'registry' | 'contact';

/** Where the scrim darkens: under the text on the left, or the full width. */
export type ScrimMode = 'left' | 'full';

export interface StarPlacement {
  /** Offset from the viewport centre, in CSS units. */
  x: string;
  y: string;
  scale: number;
  rotate: string;
}

export interface ScreenConfig {
  id: ScreenId;
  path: string;
  label: string;
  kicker: string;
  scrim: ScrimMode;
  star: StarPlacement;
}

export const SCREENS: Record<ScreenId, ScreenConfig> = {
  home: {
    id: 'home',
    path: '/',
    label: 'HOME',
    kicker: '',
    scrim: 'left',
    star: { x: '18vw', y: '-4vh', scale: 1, rotate: '-8deg' },
  },
  about: {
    id: 'about',
    path: '/about',
    label: 'ABOUT',
    kicker: 'PROFILE // 001',
    scrim: 'left',
    star: { x: '24vw', y: '6vh', scale: 1.15, rotate: '6deg' },
  },
  experience: {
    id: 'experience',
    path: '/experience',
    label: 'EXPERIENCE',
    kicker: 'RECORD // 002',
    scrim: 'left',
    star: { x: '20vw', y: '-10vh', scale: 0.9, rotate: '-14deg' },
  },
  registry: {
    id: 'registry',
    path: '/registry',
    label: 'REGISTRY',
    kicker: 'REGISTRY // 003',
    scrim: 'full',
    star: { x: '0vw', y: '4vh', scale: 1.4, rotate: '0deg' },
  },
  contact: {
    id: 'contact',
    path: '/contact',
    label: 'CONTACT',
    kicker: 'CONTACT // 004',
    scrim: 'left',
    star: { x: '-6vw', y: '8vh', scale: 1.05, rotate: '12deg' },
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
