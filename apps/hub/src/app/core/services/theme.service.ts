import { Service, signal } from '@angular/core';

// Same key as the shared Navbar, so the saved preference carries over.
const THEME_STORAGE_KEY = 'mephisto-hub-theme';
type ThemePreference = 'dark' | 'light';

/** Hub light/dark theme (it used to live in the libs/ Navbar). */
@Service()
export class ThemeService {
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  readonly isDark = signal(this.readInitialPreference() === 'dark');

  constructor() {
    this.applyToDocument(this.isDark() ? 'dark' : 'light');
  }

  /**
   * Switches theme with a circle that grows from the click; at once when
   * View Transitions are missing or the user prefers reduced motion.
   */
  toggle(event: MouseEvent): void {
    if (!document.startViewTransition || this.reducedMotion.matches) {
      this.apply(this.opposite());
      return;
    }

    const x = event.clientX || window.innerWidth;
    const y = event.clientY || window.innerHeight;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    // Routes use CSS animations, not View Transitions: this is the Hub's only
    // View Transition and it never mixes with the screen transitions.
    const root = document.documentElement;
    // The next theme is read when the update runs, not on click: a second
    // click before the first update would otherwise ask for the same theme.
    const transition = document.startViewTransition(() => this.apply(this.opposite()));

    // `ready` rejects when the transition is skipped (another one
    // interrupts it): the theme is already applied, so there is nothing to do.
    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 500,
            easing: 'ease-in-out',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => undefined);
  }

  private opposite(): ThemePreference {
    return this.isDark() ? 'light' : 'dark';
  }

  private apply(preference: ThemePreference): void {
    this.isDark.set(preference === 'dark');
    this.applyToDocument(preference);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Storage blocked or full: the theme applies for this visit only.
    }
  }

  /** Saved preference; dark when there is none or storage is unavailable. */
  private readInitialPreference(): ThemePreference {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  private applyToDocument(preference: ThemePreference): void {
    document.documentElement.style.colorScheme = preference;
  }
}
