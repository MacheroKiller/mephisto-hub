import { Component, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CharacterArt } from '../../art/character-art/character-art';
import { HINT, HudLegendService } from '../../core/services/hud-legend.service';
import { SCREENS } from '../../core/config/screens.config';
import { Icon } from '../../shared/icon/icon';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { ScrollHint } from '../../shared/scroll-hint/scroll-hint';
import { ARSENAL } from '../experience/arsenal/arsenal.data';
import { Tag } from '../../shared/tag/tag';

/** About screen: profile text on the left, character on the right. */
@Component({
  selector: 'app-about-screen',
  imports: [CharacterArt, ScreenHeader, RouterLink, Icon, ScrollHint, Tag],
  templateUrl: './about.html',
  styleUrl: './about.scss',
})
export class AboutScreen {
  protected readonly screen = SCREENS.about;

  // Tech tags come from ARSENAL's MAIN tier, so both screens stay in sync.
  protected readonly stack = ARSENAL.filter((item) => item.tier === 'main').map(
    (item) => item.name,
  );

  private readonly scrollHint = viewChild.required(ScrollHint);

  private readonly legend = inject(HudLegendService);

  constructor() {
    this.legend.show(() => (this.scrollHint().scrollable() ? [HINT.scroll] : []));
  }
}
