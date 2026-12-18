import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';
import { HeroMenuItem } from '../model/hero-menu.model';

type LetterVariant = 'paper' | 'ink' | 'red' | 'paper-red';

interface MenuLetter {
  char: string;
  variant: LetterVariant;
  tilt: string;
  scale: number;
  alt: boolean;
}

const DEFAULT_ITEMS: HeroMenuItem[] = [
  { label: 'ABOUT', href: '#about' },
  { label: 'EXPERIENCE', href: '#experience' },
  { label: 'REGISTRY', href: '#registry' },
  { label: 'CONTACT', href: '#contact' },
];

// Tablas fijas en lugar de Math.random(): cada letra tiene siempre el mismo
// recorte, así el menú no "salta" entre renders ni entre visitas.
const VARIANTS: LetterVariant[] = [
  'paper',
  'ink',
  'paper-red',
  'paper',
  'red',
  'ink',
  'paper',
  'paper-red',
  'ink',
  'red',
];
const TILTS = [-6, 4, -2, 7, -5, 3, -8, 5, -3, 6];
const SCALES = [1, 0.88, 1.06, 0.94, 1.1, 0.9];

@Component({
  selector: 'app-hero-menu',
  templateUrl: './hero-menu.html',
  styleUrl: './hero-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class HeroMenu {
  readonly items = input<HeroMenuItem[]>(DEFAULT_ITEMS);

  protected readonly active = signal(0);

  protected readonly menu = computed(() =>
    this.items().map((item, i) => ({
      ...item,
      letters: [...item.label].map(
        (char, j): MenuLetter => ({
          char,
          variant: VARIANTS[(j * 3 + i * 2) % VARIANTS.length],
          tilt: `${TILTS[(j * 7 + i * 3) % TILTS.length]}deg`,
          scale: SCALES[(j * 5 + i) % SCALES.length],
          alt: (j * 3 + i) % 4 === 1,
        }),
      ),
    })),
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('link');

  // El menú solo toma el teclado mientras está en pantalla; al bajar a las
  // secciones, las flechas vuelven a hacer scroll normal.
  private readonly inView = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const observer = new IntersectionObserver(
        ([entry]) => this.inView.set(entry.isIntersecting),
        { threshold: 0.5 },
      );
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected select(index: number): void {
    this.active.set(index);
  }

  // Controles tipo juego: ↑/↓ (y Home/End) cambian la opción activa y Enter
  // entra en ella, sin necesidad de tabular primero hasta el menú.
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.inView() || !this.ownsKeyboard(event)) return;

    const count = this.links().length;
    if (!count) return;

    if (event.key === 'Enter') {
      // Con el foco en el enlace, Enter ya navega de forma nativa.
      if (this.isInsideMenu(event.target)) return;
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

    event.preventDefault();
    this.active.set(next);
    this.links()[next].nativeElement.focus({ preventScroll: true });
  }

  // No se interceptan atajos con modificadores ni teclas dirigidas a otro
  // control (navbar, toggle de tema, campos de texto...).
  private ownsKeyboard(event: KeyboardEvent): boolean {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return false;
    }
    const target = event.target as HTMLElement | null;
    if (
      !target ||
      target === document.body ||
      target === document.documentElement
    ) {
      return true;
    }
    if (this.isInsideMenu(target)) return true;
    return !target.closest(
      'a, button, input, select, textarea, summary, [contenteditable], [tabindex]:not([tabindex="-1"])',
    );
  }

  private isInsideMenu(target: EventTarget | null): boolean {
    return target instanceof Node && this.host.nativeElement.contains(target);
  }
}
