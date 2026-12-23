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

/** Exit duration; must match `screen-leave` in _screens.scss. */
export const SCREEN_LEAVE_MS = 200;

/**
 * Screen transitions with CSS animations (not View Transitions, so clicks are
 * never blocked and the theme-change animation stays separate):
 *
 * 1. When a navigation starts, `leaving` turns true and the current content
 *    exits (opacity + blur). The navigation waits SCREEN_LEAVE_MS.
 * 2. When it ends, `leaving` turns false and the new screen plays its CSS
 *    enter animation.
 *
 * The wait blocks nothing: if another navigation arrives (a key, a click,
 * back), the router cancels the pending one and handles the new one.
 */
@Injectable({ providedIn: 'root' })
export class ScreenTransitionService {
  private readonly router = inject(Router);
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  readonly leaving = signal(false);

  /**
   * The exit was interrupted and the current screen stays (e.g. quick Enter
   * then Esc on Home): the content comes back without a route change.
   */
  readonly resumed = new Subject<void>();

  // One wait per navigation: the guard runs once per activated child route
  // (registry → registry/''), and delays must not add up.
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

  /** Waits for the current content to exit before activating the new route. */
  leave(): Promise<boolean> | boolean {
    // Initial load (nothing to take out) or reduced motion.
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
