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
import { preloadOtherCharacters } from './art/art-preload.util';
import { shouldIgnoreShortcut } from './core/utils/keyboard-shortcuts.util';
import { CurrentScreenService } from './core/services/current-screen.service';
import { ScreenTransitionService } from './core/services/screen-transition.service';
import { ProjectsService } from './core/services/projects.service';
import { ThemeService } from './core/services/theme.service';
import { BackgroundLayerComponent } from './shell/components/background-layer/background-layer.component';
import { HudComponent } from './shell/components/hud/hud.component';
import { TopPlatesComponent } from './shell/components/top-plates/top-plates.component';

@Component({
  imports: [RouterOutlet, BackgroundLayerComponent, TopPlatesComponent, HudComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
  },
})
export class AppComponent {
  private readonly router = inject(Router);
  protected readonly transition = inject(ScreenTransitionService);
  private readonly screens = inject(CurrentScreenService);
  private readonly injector = inject(Injector);
  // Injected only to apply the saved theme before the first render.
  private readonly theme = inject(ThemeService);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    // A visit that starts on Registry asks for the projects now, while that
    // screen's code is still loading.
    if (/^\/registry(\/|$)/.test(location.pathname)) this.injector.get(ProjectsService);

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
    if (this.screens.isHome() && !navigating) return;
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
