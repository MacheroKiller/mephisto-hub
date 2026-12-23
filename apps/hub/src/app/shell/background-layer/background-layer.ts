import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GENERATED_ART } from '../../art/art.generated';
import { BACKGROUND_SIZES, artSrc, artSrcset } from '../../art/art.model';
import { ScreenService } from '../../core/screen.service';
import { SCREENS } from '../../core/screens';

/**
 * - shared: common illustration (background.webp), with the character apart.
 * - legacy: Home with main.webp (character and background in one image),
 *   until background.webp and home.webp exist.
 * - provisional: no illustration, base red and CSS motifs.
 */
type BackdropMode = 'shared' | 'legacy' | 'provisional';

/** Fixed background for every screen, mounted once in the shell. */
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
