import { Component, input } from '@angular/core';
import { DESKTOP_QUERY } from '../../../../core/constants/breakpoints.constant';
import { ArtPicture } from '../../../../shared/components/art-picture/art-picture';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ProjectCardData } from '../../project-card.model';
import { Tag } from '../../../../shared/components/tag/tag';

/** Short desktops lay the card out sideways, with a tall and narrow capture. */
const SIDEWAYS_QUERY = `${DESKTOP_QUERY} and (max-height: 960px)`;

/**
 * Width the capture is shown at, for `sizes` (registry.screen.scss --card-w):
 * short desktops lay the card out sideways with a narrow capture; otherwise
 * clamp(280px, 27vw, 520px) on desktop and min(82vw, 360px) below.
 */
const CAPTURE_SIZES =
  `${SIDEWAYS_QUERY} 180px, (min-width: 1926px) 520px, ` +
  `${DESKTOP_QUERY} 27vw, (max-width: 439px) 82vw, 360px`;

/**
 * A project card. "Dimmed" cards (not the active one, when the carousel
 * scrolls) lose colour in the capture and plates only: their text keeps AA
 * contrast. Links always work with a single click.
 */
@Component({
  selector: 'app-project-card',
  imports: [Icon, ArtPicture, Tag],
  templateUrl: './project-card.html',
  // The loading skeleton's rules live apart: same card, separate concern.
  styleUrls: ['./project-card.scss', './project-card-skeleton.scss'],
  host: {
    class: 'project-card',
    '[class.project-card--active]': 'active()',
    '[class.project-card--dimmed]': 'dimmed()',
    '[class.project-card--skeleton]': 'skeleton()',
    '[class.project-card--initials]': '!card().capture',
    '[attr.inert]': 'skeleton() ? "" : null',
    '[attr.aria-hidden]': 'skeleton() ? "true" : null',
  },
})
export class ProjectCard {
  readonly card = input.required<ProjectCardData>();
  readonly active = input(false);
  readonly dimmed = input(false);
  /** Loading placeholder: same layout, text drawn as grey blocks. */
  readonly skeleton = input(false);
  /** Heading id, so the slide can be labelled by it. */
  readonly headingId = input.required<string>();

  protected readonly captureSizes = CAPTURE_SIZES;
  protected readonly sidewaysQuery = SIDEWAYS_QUERY;
}
