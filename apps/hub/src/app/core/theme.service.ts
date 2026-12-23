import { Injectable, signal } from '@angular/core';

// Misma clave que la Navbar compartida: la preferencia guardada se conserva.
const THEME_STORAGE_KEY = 'mephisto-hub-theme';
type ThemePreference = 'dark' | 'light';

/** Tema claro/oscuro del Hub (antes vivía en la Navbar de libs/). */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly isDark = signal(this.readInitialPreference() === 'dark');

  constructor() {
    this.applyToDocument(this.isDark() ? 'dark' : 'light');
  }

  /** Cambia de tema con un círculo que se expande desde el clic. */
  toggle(event: MouseEvent): void {
    const next: ThemePreference = this.isDark() ? 'light' : 'dark';

    if (!document.startViewTransition) {
      this.apply(next);
      return;
    }

    const x = event.clientX || window.innerWidth;
    const y = event.clientY || window.innerHeight;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const root = document.documentElement;
    // Marca la transición como de tema para que no herede la de las rutas.
    root.dataset['transition'] = 'theme';
    const transition = document.startViewTransition(() => this.apply(next));

    transition.ready.then(() => {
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
    });
    transition.finished.finally(() => delete root.dataset['transition']);
  }

  private apply(preference: ThemePreference): void {
    this.isDark.set(preference === 'dark');
    this.applyToDocument(preference);
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  }

  private readInitialPreference(): ThemePreference {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' ? 'light' : 'dark';
  }

  private applyToDocument(preference: ThemePreference): void {
    document.documentElement.style.colorScheme = preference;
  }
}
