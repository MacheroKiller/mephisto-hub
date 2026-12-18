import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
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

  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('link');

  protected select(index: number): void {
    this.active.set(index);
  }

  // ↑/↓ mueven el foco entre opciones (solo con el foco dentro del menú, para
  // no secuestrar el scroll de la página); Enter es el comportamiento nativo
  // del enlace.
  protected onKeydown(event: KeyboardEvent): void {
    const count = this.links().length;
    if (!count) return;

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
    this.links()[next].nativeElement.focus();
  }
}
