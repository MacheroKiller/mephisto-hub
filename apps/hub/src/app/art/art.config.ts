// Encuadre de cada personaje. Todo es relativo (%, vh): al reemplazar un
// original por otro más grande y volver a ejecutar `bun run hub:art`, el
// encuadre en pantalla no cambia. Ajustar un encuadre = cambiar un valor aquí.
import { CharacterId } from './art.model';
import { ScreenId } from '../core/screens';

export interface CharacterFrame {
  screen: ScreenId;
  /** Lado de la pantalla en que va el personaje (el contenido, al otro). */
  side: 'right';
  /**
   * Escritorio: alto del personaje en % de la zona de la pantalla (entre las
   * placas y el HUD), y separación del borde derecho e inferior en %.
   */
  height: string;
  right: string;
  bottom: string;
  /** Multiplicador sobre `height`, para afinar sin tocar lo demás. */
  scale: number;
  /** Punto de enfoque (object-position) cuando el espacio es más estrecho. */
  focus: string;
  /** Tablet y móvil: alto del personaje arriba del contenido. */
  mobileHeight: string;
  mobileFocus: string;
  /** Proporción ancho/alto de la silueta temporal si falta la imagen. */
  fallbackAspect: number;
}

export const CHARACTER_FRAMES: Record<CharacterId, CharacterFrame> = {
  // Horizontal y cortado a la derecha y abajo: anclado a esa esquina para
  // que el corte del abrigo coincida con el borde de la pantalla.
  home: {
    screen: 'home',
    side: 'right',
    height: '100%',
    right: '0%',
    bottom: '0%',
    scale: 1,
    focus: '100% 100%',
    mobileHeight: '50vh',
    mobileFocus: '100% 0%',
    fallbackAspect: 0.86,
  },
  about: {
    screen: 'about',
    side: 'right',
    height: '100%',
    right: '4%',
    bottom: '0%',
    scale: 1,
    focus: '50% 100%',
    mobileHeight: '46vh',
    mobileFocus: '50% 0%',
    fallbackAspect: 0.67,
  },
  experience: {
    screen: 'experience',
    side: 'right',
    height: '100%',
    right: '6%',
    bottom: '0%',
    scale: 1,
    focus: '50% 100%',
    mobileHeight: '46vh',
    mobileFocus: '50% 0%',
    fallbackAspect: 0.49,
  },
  contact: {
    screen: 'contact',
    side: 'right',
    height: '100%',
    right: '4%',
    bottom: '0%',
    scale: 1,
    focus: '30% 100%',
    mobileHeight: '46vh',
    mobileFocus: '40% 0%',
    fallbackAspect: 0.59,
  },
};

/**
 * Alto aproximado de la zona de pantalla en escritorio: viewport menos
 * placas y HUD. Solo se usa para `sizes` (elegir el archivo adecuado).
 */
export const STAGE_HEIGHT = 'calc(100vh - 112px)';
