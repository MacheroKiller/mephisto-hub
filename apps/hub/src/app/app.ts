import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, filter, map, skip } from 'rxjs';
import { preloadOtherCharacters } from './art/art-preload';
import { shouldIgnoreShortcut } from './core/utils/keyboard-shortcuts.util';
import { CurrentScreenService } from './core/services/current-screen.service';
import { ScreenTransitionService } from './core/services/screen-transition.service';
import { ProjectsService } from './core/services/projects.service';
import { ThemeService } from './core/services/theme.service';
import { BackgroundLayer } from './shell/background-layer/background-layer';
import { Hud } from './shell/hud/hud';
import { TopPlates } from './shell/top-plates/top-plates';

@Component({
  imports: [RouterOutlet, BackgroundLayer, TopPlates, Hud],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
  },
})
export class App {
  private readonly router = inject(Router);
  protected readonly transition = inject(ScreenTransitionService);
  private readonly screens = inject(CurrentScreenService);
  private readonly injector = inject(Injector);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    // Applies the saved theme before the first render.
    inject(ThemeService);

    // A visit that starts on Registry asks for the projects now, while that
    // screen's code is still loading.
    if (/^\/registry(\/|$)/.test(location.pathname)) inject(ProjectsService);

    // After the first screen, the rest of the art downloads at idle.
    afterNextRender(() => preloadOtherCharacters(this.screens.current()));

    // On a screen change (not on initial load), the content scrolls back to
    // the top and focus moves to the new screen's h1. Query-only changes
    // (Registry's ?project=) keep the screen, its scroll and its focus.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        afterNextRender({ write: () => this.focusHeading() }, { injector: this.injector }),
      );

    // If the exit is interrupted and the screen stays, focus returns to the
    // element the screen marks (on Home, the active menu option).
    this.transition.resumed
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.main()
          .nativeElement.querySelector<HTMLElement>('[data-resume-focus]')
          ?.focus({ preventScroll: true }),
      );
  }

  /**
   * Esc returns to the menu from any screen, also during a transition away
   * from Home: the last key pressed wins.
   */
  protected onEscape(event: Event): void {
    const keyEvent = event as KeyboardEvent;
    if (shouldIgnoreShortcut(keyEvent)) return;
    const navigating = this.router.currentNavigation() !== null;
    if (this.screens.current() === 'home' && !navigating) return;
    keyEvent.preventDefault();
    this.router.navigateByUrl('/');
  }

  // An href="#main" would navigate to "/#main" (Home) from another route, so
  // the content is focused without touching the URL.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  private focusHeading(): void {
    const main = this.main().nativeElement;
    main.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
    main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }
}
