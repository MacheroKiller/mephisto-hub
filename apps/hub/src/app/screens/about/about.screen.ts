import { Component, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CharacterArtComponent } from '../../art/components/character-art/character-art.component';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend.service';
import { SCREENS } from '../../core/config/screens.config';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ScreenHeaderComponent } from '../../shared/components/screen-header/screen-header.component';
import { ScrollHintComponent } from '../../shared/components/scroll-hint/scroll-hint.component';
import { ARSENAL } from '../../shared/data/arsenal.data';
import { TagComponent } from '../../shared/components/tag/tag.component';

/** About screen: profile text on the left, character on the right. */
@Component({
  selector: 'app-about-screen',
  imports: [
    CharacterArtComponent,
    ScreenHeaderComponent,
    RouterLink,
    IconComponent,
    ScrollHintComponent,
    TagComponent,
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

  private readonly scrollHint = viewChild.required(ScrollHintComponent);

  constructor() {
    this.legend.show(() => (this.scrollHint().scrollable() ? [HINT.scroll] : []));
  }
}
