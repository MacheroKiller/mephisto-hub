import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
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
  private readonly band = viewChild<ElementRef<HTMLElement>>('band');

  // Se incrementa cuando cambia el tamaño del menú (carga de fuentes,
  // resize) para volver a medir la opción activa.
  private readonly layoutTick = signal(0);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      // Cada opción cambia de ancho al cargar las fuentes aunque el
      // contenedor no cambie: se observan una por una.
      const remeasure = () => this.layoutTick.update((tick) => tick + 1);
      const resize = new ResizeObserver(remeasure);
      resize.observe(this.host.nativeElement);
      this.links().forEach((link) => resize.observe(link.nativeElement));
      document.fonts?.ready.then(remeasure);

      destroyRef.onDestroy(() => resize.disconnect());
    });

    // La franja sigue a la opción activa: se mide en la fase de lectura y se
    // escribe en la de escritura para no forzar layouts intercalados.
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

        // La primera colocación es instantánea; desde ahí, se anima.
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

  // Controles tipo juego: ↑/↓ (y Home/End) cambian la opción activa y Enter
  // entra en ella, sin necesidad de tabular primero hasta el menú.
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.isOnScreen() || this.isForeignShortcut(event)) return;

    const count = this.links().length;
    if (!count) return;

    if (event.key === 'Enter') {
      // Enter sobre otro botón o enlace (o sobre el propio enlace del menú)
      // conserva su comportamiento nativo; si no, entra en la opción activa.
      if (this.isInteractive(event.target)) return;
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

    // Las flechas mueven la selección esté donde esté el foco (navbar, botón
    // de tema...), salvo en campos donde se escribe.
    event.preventDefault();
    this.active.set(next);
    this.links()[next].nativeElement.focus({ preventScroll: true });
  }

  // El menú solo toma el teclado mientras al menos la mitad está en pantalla;
  // al bajar a las secciones, las flechas vuelven a hacer scroll normal. Se
  // mide en cada tecla (no con IntersectionObserver) para no depender de
  // cuándo el navegador entrega las notificaciones.
  private isOnScreen(): boolean {
    const box = this.host.nativeElement.getBoundingClientRect();
    if (!box.height) return false;
    const visible =
      Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
    return visible / box.height >= 0.5;
  }

  // Se respetan los atajos con modificadores y la edición de texto.
  private isForeignShortcut(event: KeyboardEvent): boolean {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return true;
    }
    const target = event.target;
    return (
      target instanceof HTMLElement &&
      !!target.closest('input, select, textarea, [contenteditable]')
    );
  }

  private isInteractive(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLElement &&
      !!target.closest('a, button, summary, [tabindex]:not([tabindex="-1"])')
    );
  }
}
