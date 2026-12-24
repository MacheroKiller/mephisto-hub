import { Component, computed, input } from '@angular/core';
import { GeneratedImage } from '../../../art/art.model';
import { artSrc, artSrcset } from '../../../art/art-srcset.util';

/**
 * A generated image (`bun run hub:art`) as AVIF and WebP with a WebP fallback.
 * Always decorative (`alt=""`). It fills its host; the host decides the box,
 * and `--picture-fit` / `--picture-position` how the image sits in it.
 */
@Component({
  selector: 'app-art-picture',
  templateUrl: './art-picture.component.html',
  styleUrl: './art-picture.component.scss',
})
export class ArtPictureComponent {
  readonly image = input.required<GeneratedImage>();
  readonly sizes = input.required<string>();
  /** The screen's main image (LCP): fetched with high priority. */
  readonly priority = input(false);
  /** Off screen at first: loaded and decoded lazily. */
  readonly lazy = input(false);

  protected readonly avif = computed(() => artSrcset(this.image(), 'avif'));
  protected readonly webp = computed(() => artSrcset(this.image(), 'webp'));
  protected readonly src = computed(() => artSrc(this.image(), 'webp'));
}
