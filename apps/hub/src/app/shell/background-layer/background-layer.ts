import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GENERATED_ART } from '../../art/art.generated';
import { BACKGROUND_SIZES, artSrc, artSrcset } from '../../art/art.model';
import { ScreenService } from '../../core/screen.service';
import { SCREENS } from '../../core/screens';

/**
 * - shared: ilustración común (background.webp), con el personaje aparte.
 * - legacy: Home con main.webp (personaje y fondo en una sola imagen), hasta
 *   que existan background.webp y home.webp.
 * - provisional: sin ilustración, rojo de base y motivos CSS.
 */
type BackdropMode = 'shared' | 'legacy' | 'provisional';

/** Fondo fijo de todas las pantallas: se monta una vez en el shell. */
@Component({
  selector: 'app-background-layer',
  templateUrl: './background-layer.html',
  styleUrl: './background-layer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class BackgroundLayer {
  private readonly screens = inject(ScreenService);

  protected readonly sizes = BACKGROUND_SIZES;

  protected readonly screen = computed(() => SCREENS[this.screens.current()]);

  protected readonly mode = computed<BackdropMode>(() => {
    const art = GENERATED_ART;
    const isHome = this.screen().id === 'home';
    if (isHome && !(art.background && art.characters.home)) return 'legacy';
    return art.background ? 'shared' : 'provisional';
  });

  protected readonly background = computed(() => {
    const image = GENERATED_ART.background;
    return image
      ? {
          avif: artSrcset(image, 'avif'),
          webp: artSrcset(image, 'webp'),
          src: artSrc(image, 'webp'),
          width: image.width,
          height: image.height,
        }
      : null;
  });
}
