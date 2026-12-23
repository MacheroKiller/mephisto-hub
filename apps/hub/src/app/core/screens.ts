// Configuración de cada pantalla del Hub: ruta, etiqueta del menú,
// antetítulo y cómo se coloca el fondo compartido (estrella y degradado).
export type ScreenId = 'home' | 'about' | 'experience' | 'registry' | 'contact';

/** Dónde oscurece el degradado: bajo el texto a la izquierda o todo el ancho. */
export type ScrimMode = 'left' | 'full';

export interface StarPlacement {
  /** Desplazamiento desde el centro del viewport, en unidades CSS. */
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

/** Opciones del menú de Home, en orden. */
export const MENU_SCREENS: ScreenId[] = [
  'about',
  'experience',
  'registry',
  'contact',
];

/** Pantalla que corresponde a una URL (sin query ni fragmento). */
export function screenFromPath(path: string): ScreenId {
  const segment = path.split(/[?#]/)[0].split('/').filter(Boolean)[0] ?? '';
  const match = MENU_SCREENS.find((id) => SCREENS[id].path === `/${segment}`);
  return match ?? 'home';
}
