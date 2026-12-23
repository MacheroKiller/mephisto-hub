import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, skip } from 'rxjs';
import { preloadOtherCharacters } from './art/art-preload';
import { isForeignShortcut } from './core/keyboard';
import { ScreenService } from './core/screen.service';
import { ScreenTransitionService } from './core/screen-transition.service';
import { ThemeService } from './core/theme.service';
import { BackgroundLayer } from './shell/background-layer/background-layer';
import { Hud } from './shell/hud/hud';
import { TopPlates } from './shell/top-plates/top-plates';

@Component({
  imports: [RouterOutlet, BackgroundLayer, TopPlates, Hud],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
  },
})
export class App {
  private readonly router = inject(Router);
  protected readonly transition = inject(ScreenTransitionService);
  private readonly screens = inject(ScreenService);
  private readonly injector = inject(Injector);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    // Aplica el tema guardado antes del primer render.
    inject(ThemeService);

    // Tras la primera pantalla, el resto del arte se descarga en reposo.
    afterNextRender(() => preloadOtherCharacters(this.screens.current()));

    // Al cambiar de pantalla (no en la carga inicial), el contenido vuelve
    // arriba y el foco pasa al h1 de la nueva pantalla.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        afterNextRender({ write: () => this.focusHeading() }, { injector: this.injector }),
      );

    // Si la salida se interrumpe y la pantalla se queda, el foco vuelve al
    // elemento que la pantalla marque (en Home, la opción activa del menú).
    this.transition.resumed
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.main()
          .nativeElement.querySelector<HTMLElement>('[data-resume-focus]')
          ?.focus({ preventScroll: true }),
      );
  }

  /**
   * Esc vuelve al menú desde cualquier pantalla. También durante una
   * transición que sale de Home: la última tecla pulsada es la que manda.
   */
  protected onEscape(event: Event): void {
    const keyEvent = event as KeyboardEvent;
    if (isForeignShortcut(keyEvent)) return;
    const navigating = this.router.currentNavigation() !== null;
    if (this.screens.current() === 'home' && !navigating) return;
    keyEvent.preventDefault();
    this.router.navigateByUrl('/');
  }

  // Un href="#main" navegaría a "/#main" (Home) desde otra ruta: se enfoca
  // el contenido sin tocar la URL.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  private focusHeading(): void {
    const main = this.main().nativeElement;
    main.scrollTop = 0;
    window.scrollTo({ top: 0 });
    main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }
}
