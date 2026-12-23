import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, tap } from 'rxjs';
import { MENU_SCREENS, ScreenId, screenFromPath } from './screens';

/** Pantalla activa y última opción visitada del menú. */
@Injectable({ providedIn: 'root' })
export class ScreenService {
  private readonly router = inject(Router);

  private readonly lastVisited = signal<ScreenId>(
    this.initialScreen() === 'home' ? MENU_SCREENS[0] : this.initialScreen(),
  );

  /** Índice en el menú de la última pantalla visitada (0 si ninguna). */
  readonly lastMenuIndex = computed(() =>
    Math.max(0, MENU_SCREENS.indexOf(this.lastVisited())),
  );

  // El valor inicial sale de la URL: así el fondo no muestra Home un instante
  // al abrir directamente /about.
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
