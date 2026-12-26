import { Component, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CharacterArt } from '../../art/components/character-art/character-art';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend/hud-legend.service';
import { SCREENS } from '../../core/config/screens.config';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ScreenHeader } from '../../shared/components/screen-header/screen-header';
import { ScrollHint } from '../../shared/components/scroll-hint/scroll-hint';
import { ARSENAL } from '../../shared/data/arsenal.data';
import { Tag } from '../../shared/components/tag/tag';

/** About screen: profile text on the left, character on the right. */
@Component({
  selector: 'app-about-screen',
  imports: [
    CharacterArt,
    ScreenHeader,
    RouterLink,
    Icon,
    ScrollHint,
    Tag,
  ],
  templateUrl: './about.screen.html',
  styleUrl: './about.screen.scss',
})
export class AboutScreen {
  private readonly legend = inject(HudLegendService);

  protected readonly screen = SCREENS.about;

  // Tech tags come from ARSENAL's MAIN tier, so both screens stay in sync.
  protected readonly stack = ARSENAL.filter((item) => item.tier === 'main').map(
    (item) => item.name,
  );

  private readonly scrollHint = viewChild.required(ScrollHint);

  constructor() {
    this.legend.show(() => (this.scrollHint().scrollable() ? [HINT.scroll] : []));
  }
}
