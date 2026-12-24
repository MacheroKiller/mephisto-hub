import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { isForeignShortcut, isInteractive } from '../../../core/keyboard';
import { ScreenService } from '../../../core/screen.service';
import { MENU_SCREENS, SCREENS } from '../../../core/screens';
import { CutoutWord } from '../../../shared/cutout-word/cutout-word';
import { HeroMenuItem } from '../model/hero-menu.model';

const DEFAULT_ITEMS: HeroMenuItem[] = MENU_SCREENS.map((id) => ({
  label: SCREENS[id].label,
  path: SCREENS[id].path,
}));

@Component({
  selector: 'app-hero-menu',
  templateUrl: './hero-menu.html',
  styleUrl: './hero-menu.scss',
  imports: [RouterLink, CutoutWord],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class HeroMenu {
  readonly items = input<HeroMenuItem[]>(DEFAULT_ITEMS);

  private readonly screens = inject(ScreenService);
  private readonly destroyRef = inject(DestroyRef);

  // Coming back from a screen, the visited option stays selected.
  protected readonly active = signal(this.screens.lastMenuIndex());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('link');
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

  protected select(index: number): void {
    this.active.set(index);
  }

  // Game-style controls: ↑/↓ (and Home/End) change the active option and
  // Enter opens it, without tabbing to the menu first.
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.isOnScreen() || isForeignShortcut(event)) return;

    const count = this.links().length;
    if (!count) return;

    if (event.key === 'Enter') {
      // Enter on another button or link (or on the menu link itself) keeps
      // its native behaviour; otherwise it opens the active option.
      if (isInteractive(event.target)) return;
      event.preventDefault();
      this.links()[this.active()].nativeElement.click();
      return;
    }

    const moves: Record<string, number> = {
      ArrowDown: (this.active() + 1) % count,
      ArrowUp: (this.active() - 1 + count) % count,
      Home: 0,
      End: count - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;

    // Arrows move the selection wherever focus is (plates, theme button...),
    // except in text fields.
    event.preventDefault();
    this.active.set(next);
    this.links()[next].nativeElement.focus({ preventScroll: true });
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
