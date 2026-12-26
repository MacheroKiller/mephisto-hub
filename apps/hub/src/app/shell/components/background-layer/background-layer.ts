import { Component, computed, inject } from '@angular/core';
import { GENERATED_ART } from '../../../art/art.generated';
import { BACKGROUND_SIZES } from '../../../art/art.config';
import { ArtPicture } from '../../../shared/components/art-picture/art-picture';
import { CurrentScreenService } from '../../../core/services/current-screen/current-screen.service';
import { SCREENS } from '../../../core/config/screens.config';

/**
 * - shared: common illustration (background.webp); each screen adds its
 *   character.
 * - provisional: no illustration yet, base red and CSS motifs.
 */
type BackdropMode = 'shared' | 'provisional';

/** Fixed background for every screen, mounted once in the shell. */
@Component({
  selector: 'app-background-layer',
  templateUrl: './background-layer.html',
  styleUrl: './background-layer.scss',
  imports: [ArtPicture],
  host: { 'aria-hidden': 'true' },
})
export class BackgroundLayer {
  private readonly screens = inject(CurrentScreenService);

  protected readonly sizes = BACKGROUND_SIZES;

  protected readonly screen = computed(() => SCREENS[this.screens.current()]);

  protected readonly background = GENERATED_ART.background;
  protected readonly mode: BackdropMode = this.background ? 'shared' : 'provisional';
}
