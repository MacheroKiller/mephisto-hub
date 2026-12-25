import { Service, signal } from '@angular/core';
import { prefersReducedMotion } from '../../utils/prefers-reduced-motion.util';

const THEME_STORAGE_KEY = 'teamflow-theme';
type ThemePreference = 'dark' | 'light';

/** Light and dark theme. A small copy of the Hub's, until both share it. */
@Service()
export class ThemeService {
  readonly isDark = signal(this.savedPreference() === 'dark');

  constructor() {
    this.applyToDocument();
  }

  /**
   * Switches theme with a circle that grows from the click; at once when
   * View Transitions are missing or the user prefers reduced motion.
   */
  toggle(event: MouseEvent): void {
    if (!document.startViewTransition || prefersReducedMotion()) {
      this.switch();
      return;
    }

    // With the keyboard the click has no position: start at the button.
    const button = (event.currentTarget as Element).getBoundingClientRect();
    const x = event.clientX || button.x + button.width / 2;
    const y = event.clientY || button.y + button.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    // `ready` rejects when another transition interrupts this one: the theme is
    // already applied, so there is nothing to do.
    document
      .startViewTransition(() => this.switch())
      .ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 400,
            easing: 'ease-in-out',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => undefined);
  }

  private switch(): void {
    this.isDark.update((isDark) => !isDark);
    this.applyToDocument();
    try {
      localStorage.setItem(THEME_STORAGE_KEY, this.preference());
    } catch {
      // Storage blocked or full: the theme applies for this visit only.
    }
  }

  private preference(): ThemePreference {
    return this.isDark() ? 'dark' : 'light';
  }

  private savedPreference(): ThemePreference {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light'
        ? 'light'
        : 'dark';
    } catch {
      return 'dark';
    }
  }

  private applyToDocument(): void {
    document.documentElement.style.colorScheme = this.preference();
  }
}
