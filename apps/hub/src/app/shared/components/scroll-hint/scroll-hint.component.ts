import {
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';
import { shouldIgnoreShortcut } from '../../../core/utils/keyboard-shortcuts.util';
import { onScrollEnd } from '../../../core/utils/on-scroll-end.util';
import { prefersReducedMotion } from '../../../core/utils/prefers-reduced-motion.util';
import { IconComponent } from '../icon/icon.component';

/**
 * "More below" cue for a screen's scrolling content column (desktop only):
 * a fade with an arrow that disappears once the end is reached. It sits next
 * to the column, not inside it, so it never changes the content height.
 *
 * While the column actually scrolls it is made focusable, so it can be
 * scrolled with the keyboard. With `arrowKeys`, ↑ ↓ scroll it from anywhere
 * on the screen.
 */
@Component({
  selector: 'app-scroll-hint',
  imports: [IconComponent],
  template: `<span class="scroll-hint__arrow"><app-icon name="arrow-downward" /></span>`,
  styleUrl: './scroll-hint.component.scss',
  host: {
    'aria-hidden': 'true',
    '[class.scroll-hint--visible]': 'more()',
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class ScrollHintComponent {
  /** The scrolling element (the screen's content column). */
  readonly target = input.required<HTMLElement>();
  /** ↑ ↓ scroll the column while it does not fit; otherwise they keep their
   * default behaviour. */
  readonly arrowKeys = input(false);

  private readonly destroyRef = inject(DestroyRef);

  protected readonly more = signal(false);
  /** The column has more content than fits (for the HUD's ↑↓ Scroll). */
  readonly scrollable = signal(false);
  /** Destination of a smooth scroll in progress, so repeated keys add up. */
  private pendingTop: number | null = null;

  constructor() {
    afterNextRender(() => {
      const area = this.target();
      const update = () => this.update(area);

      // Firefox also fires scrollend when the next key press interrupts a
      // smooth scroll: only reaching the destination clears it.
      const settle = () => {
        if (this.pendingTop !== null && Math.abs(area.scrollTop - this.pendingTop) <= 2) {
          this.pendingTop = null;
        }
      };
      // The user scrolls by other means: start from where they leave it.
      const release = () => (this.pendingTop = null);
      const manual = ['wheel', 'touchstart', 'pointerdown'] as const;
      area.addEventListener('scroll', update, { passive: true });
      const stopSettle = onScrollEnd(area, settle);
      for (const type of manual) area.addEventListener(type, release, { passive: true });
      window.addEventListener('resize', update);
      // Content changes (tabs, loaded data, fonts, images) change the
      // scroll height without resizing the column itself.
      const mutations = new MutationObserver(update);
      mutations.observe(area, { childList: true, subtree: true });
      const sizes = new ResizeObserver(update);
      sizes.observe(area);
      area.addEventListener('load', update, true);
      document.fonts?.ready.then(update);
      update();

      this.destroyRef.onDestroy(() => {
        area.removeEventListener('scroll', update);
        stopSettle();
        for (const type of manual) area.removeEventListener(type, release);
        window.removeEventListener('resize', update);
        area.removeEventListener('load', update, true);
        mutations.disconnect();
        sizes.disconnect();
      });
    });
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.arrowKeys()) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (shouldIgnoreShortcut(event)) return;
    if (this.scrollStep(event.key === 'ArrowDown' ? 1 : -1)) event.preventDefault();
  }

  /** Scrolls the column a step up or down; false if it does not scroll. */
  private scrollStep(direction: 1 | -1): boolean {
    if (!this.scrollable()) return false;
    const area = this.target();
    const smooth = !prefersReducedMotion();
    const max = area.scrollHeight - area.clientHeight;
    const from = this.pendingTop ?? area.scrollTop;
    const top = Math.min(max, Math.max(0, from + direction * Math.round(area.clientHeight * 0.3)));
    this.pendingTop = smooth && top !== area.scrollTop ? top : null;
    area.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    return true;
  }

  private update(area: HTMLElement): void {
    const max = area.scrollHeight - area.clientHeight;
    const scrollable = max > 4 && getComputedStyle(area).overflowY !== 'visible';
    this.scrollable.set(scrollable);
    this.more.set(scrollable && area.scrollTop < max - 4);
    if (scrollable) area.tabIndex = 0;
    else area.removeAttribute('tabindex');
  }
}
