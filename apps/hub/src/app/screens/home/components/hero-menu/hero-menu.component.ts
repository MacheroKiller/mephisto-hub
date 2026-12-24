import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrentScreenService } from '../../../../core/services/current-screen.service';
import { MENU_SCREENS, SCREENS } from '../../../../core/config/screens.config';
import { CutoutWordComponent } from '../../../../shared/components/cutout-word/cutout-word.component';
import { SelectionNav } from '../../../../shared/utils/selection-nav.util';

/** Menu options, in order. */
const ITEMS = MENU_SCREENS.map((id) => ({
  label: SCREENS[id].label,
  path: SCREENS[id].path,
}));

@Component({
  selector: 'app-hero-menu',
  templateUrl: './hero-menu.component.html',
  styleUrl: './hero-menu.component.scss',
  imports: [RouterLink, CutoutWordComponent],
  host: {
    '(document:keydown)': 'nav.onKeydown($event)',
  },
})
export class HeroMenuComponent {
  protected readonly items = ITEMS;

  private readonly screens = inject(CurrentScreenService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('link');

  // ↑ ↓ (and Home/End) change the option and Enter opens it, without tabbing
  // to the menu first. Coming back from a screen, the visited option stays
  // selected.
  protected readonly nav = new SelectionNav({
    items: this.links,
    initial: this.screens.lastMenuIndex(),
    enabled: () => this.isOnScreen(),
    homeAndEnd: true,
  });
  protected readonly active = this.nav.active;

  private readonly band = viewChild<ElementRef<HTMLElement>>('band');

  // Bumped whenever the menu size changes (fonts loading, resize) so the
  // active option is measured again.
  private readonly layoutTick = signal(0);

  constructor() {
    afterNextRender(() => {
      // Each option changes width when fonts load even if the container
      // does not, so every one is observed.
      const remeasure = () => this.layoutTick.update((tick) => tick + 1);
      const resize = new ResizeObserver(remeasure);
      resize.observe(this.host.nativeElement);
      this.links().forEach((link) => resize.observe(link.nativeElement));
      document.fonts?.ready.then(remeasure);

      this.destroyRef.onDestroy(() => resize.disconnect());
    });

    // The band follows the active option: measured in the read phase and
    // written in the write phase to avoid interleaved forced layouts.
    afterRenderEffect({
      earlyRead: () => {
        this.layoutTick();
        const link = this.links()[this.active()]?.nativeElement;
        return link
          ? { y: link.offsetTop, h: link.offsetHeight, w: link.offsetWidth }
          : null;
      },
      write: (rect) => {
        const box = rect();
        const band = this.band()?.nativeElement;
        if (!box || !band) return;

        band.style.setProperty('--y', `${box.y}px`);
        band.style.setProperty('--h', `${box.h}px`);
        band.style.setProperty('--w', `${box.w}px`);

        // The first placement is instant; it animates from then on.
        if (!band.classList.contains('hero-menu__band--ready')) {
          requestAnimationFrame(() =>
            band.classList.add('hero-menu__band--ready'),
          );
        }
      },
    });
  }

  // The menu only takes the keyboard while at least half of it is on screen;
  // on mobile, once scrolled past, arrows scroll the page again. Measured on
  // every key press (not with IntersectionObserver) so it does not depend on
  // when the browser delivers notifications.
  private isOnScreen(): boolean {
    const box = this.host.nativeElement.getBoundingClientRect();
    if (!box.height) return false;
    const visible =
      Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
    return visible / box.height >= 0.5;
  }
}
