import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CanActivateChildFn,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { Subject } from 'rxjs';

/** Duración de la salida; debe coincidir con `screen-leave` en _screens.scss. */
export const SCREEN_LEAVE_MS = 200;

/**
 * Transición entre pantallas con animaciones CSS (no View Transitions, para
 * no bloquear clics ni mezclarse con la animación del cambio de tema):
 *
 * 1. Al empezar una navegación, `leaving` pasa a true y el contenido actual
 *    sale (opacidad + desenfoque). La navegación espera SCREEN_LEAVE_MS.
 * 2. Al terminar, `leaving` vuelve a false y la nueva pantalla entra con su
 *    animación CSS de entrada.
 *
 * La espera no bloquea nada: si llega otra navegación (otra tecla, un clic,
 * atrás), el router cancela la anterior y atiende la nueva.
 */
@Injectable({ providedIn: 'root' })
export class ScreenTransitionService {
  private readonly router = inject(Router);
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  readonly leaving = signal(false);

  /**
   * La salida se interrumpió y la pantalla actual se queda (p. ej. Enter y
   * Esc rápidos en Home): el contenido vuelve sin cambiar de ruta.
   */
  readonly resumed = new Subject<void>();

  // Una espera por navegación: el guard corre una vez por cada ruta hija
  // activada (registry → registry/''), y no debe sumar retrasos.
  private pending: { id: number; done: Promise<boolean> } | null = null;

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      const superseded =
        event instanceof NavigationCancel &&
        event.code === NavigationCancellationCode.SupersededByNewNavigation;
      const stays =
        event instanceof NavigationSkipped ||
        (event instanceof NavigationCancel && !superseded);
      if (stays && this.leaving()) this.resumed.next();
      if (stays || event instanceof NavigationEnd || event instanceof NavigationError) {
        this.leaving.set(false);
      }
    });
  }

  /** Espera la salida del contenido actual antes de activar la nueva ruta. */
  leave(): Promise<boolean> | boolean {
    // Carga inicial (no hay pantalla que sacar) o movimiento reducido.
    if (!this.router.navigated || this.reducedMotion.matches) return true;

    const id = this.router.currentNavigation()?.id ?? -1;
    if (this.pending?.id === id) return this.pending.done;

    this.leaving.set(true);
    const done = new Promise<boolean>((resolve) =>
      setTimeout(() => resolve(true), SCREEN_LEAVE_MS),
    );
    this.pending = { id, done };
    return done;
  }
}

export const screenLeaveGuard: CanActivateChildFn = () =>
  inject(ScreenTransitionService).leave();
