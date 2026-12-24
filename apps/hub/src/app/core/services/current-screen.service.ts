import { Service, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, tap } from 'rxjs';
import { MENU_SCREENS, screenFromPath } from '../config/screens.config';
import { ScreenId } from '../models/screen.model';

/** Active screen and the last visited menu option. */
@Service()
export class CurrentScreenService {
  private readonly router = inject(Router);

  private readonly lastVisited = signal<ScreenId>(
    this.initialScreen() === 'home' ? MENU_SCREENS[0] : this.initialScreen(),
  );

  /** Menu index of the last visited screen (0 if none). */
  readonly lastMenuIndex = computed(() =>
    Math.max(0, MENU_SCREENS.indexOf(this.lastVisited())),
  );

  // The initial value comes from the URL, so the background does not flash
  // Home when /about is opened directly.
  readonly current = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.readScreen()),
      tap((screen) => {
        if (screen !== 'home') this.lastVisited.set(screen);
      }),
    ),
    { initialValue: this.initialScreen() },
  );

  private initialScreen(): ScreenId {
    return screenFromPath(location.pathname);
  }

  private readScreen(): ScreenId {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return (route.data['screen'] as ScreenId | undefined) ?? 'home';
  }
}
