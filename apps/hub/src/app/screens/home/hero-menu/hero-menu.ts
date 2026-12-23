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

  // Al volver desde una pantalla, la opción visitada sigue seleccionada.
  protected readonly active = signal(inject(ScreenService).lastMenuIndex());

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
    if (!this.isOnScreen() || isForeignShortcut(event)) return;

    const count = this.links().length;
    if (!count) return;

    if (event.key === 'Enter') {
      // Enter sobre otro botón o enlace (o sobre el propio enlace del menú)
      // conserva su comportamiento nativo; si no, entra en la opción activa.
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

    // Las flechas mueven la selección esté donde esté el foco (placas, botón
    // de tema...), salvo en campos donde se escribe.
    event.preventDefault();
    this.active.set(next);
    this.links()[next].nativeElement.focus({ preventScroll: true });
  }

  // El menú solo toma el teclado mientras al menos la mitad está en pantalla;
  // en móvil, al bajar, las flechas vuelven a hacer scroll normal. Se
  // mide en cada tecla (no con IntersectionObserver) para no depender de
  // cuándo el navegador entrega las notificaciones.
  private isOnScreen(): boolean {
    const box = this.host.nativeElement.getBoundingClientRect();
    if (!box.height) return false;
    const visible =
      Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
    return visible / box.height >= 0.5;
  }
}
