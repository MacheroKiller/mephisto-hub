import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { artSrc, artSrcset } from '../../../art/art.model';
import { Icon } from '../../../shared/icon/icon';
import { ProjectCardData } from './project-card.model';

/** Width the capture is shown at, for `sizes`. */
const CAPTURE_SIZES = '(min-width: 1024px) 380px, 82vw';

/**
 * A project card. "Dimmed" cards (not the active one, when the carousel
 * scrolls) lose colour in the capture and plates only: their text keeps AA
 * contrast. Links always work with a single click.
 */
@Component({
  selector: 'app-project-card',
  imports: [Icon],
  templateUrl: './project-card.html',
  styleUrl: './project-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'project-card',
    '[class.project-card--active]': 'active()',
    '[class.project-card--dimmed]': 'dimmed()',
  },
})
export class ProjectCard {
  readonly card = input.required<ProjectCardData>();
  readonly active = input(false);
  readonly dimmed = input(false);
  /** Heading id, so the slide can be labelled by it. */
  readonly headingId = input.required<string>();

  protected readonly capture = computed(() => {
    const image = this.card().capture;
    if (!image) return null;
    return {
      avif: artSrcset(image, 'avif'),
      webp: artSrcset(image, 'webp'),
      src: artSrc(image, 'webp'),
      width: image.width,
      height: image.height,
      sizes: CAPTURE_SIZES,
    };
  });
}
