import { DestroyRef, Service, computed, inject, signal } from '@angular/core';

/** One entry of the HUD key legend, e.g. ↑↓ SELECT. */
export interface KeyHint {
  keys: string;
  label: string;
}

export const HINT = {
  select: { keys: '↑↓', label: 'Select' },
  scroll: { keys: '↑↓', label: 'Scroll' },
  confirm: { keys: 'Enter', label: 'Confirm' },
  tab: { keys: '←→', label: 'Tab' },
  selectSide: { keys: '←→', label: 'Select' },
} satisfies Record<string, KeyHint>;

const NONE = (): KeyHint[] => [];

/**
 * Keys the current screen answers to, for the HUD legend. Each screen calls
 * `show()` from its constructor with a reactive list (it can depend on the
 * tab, on whether there is something to scroll…); it is cleared when the
 * screen goes away. The HUD adds Esc · Back outside Home.
 */
@Service()
export class HudLegend {
  private readonly source = signal<() => KeyHint[]>(NONE);

  readonly hints = computed(() => this.source()());

  show(hints: () => KeyHint[]): void {
    this.source.set(hints);
    inject(DestroyRef).onDestroy(() => {
      // The next screen may already have registered its own.
      if (this.source() === hints) this.source.set(NONE);
    });
  }
}
