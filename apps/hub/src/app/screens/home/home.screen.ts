import { Component, inject } from '@angular/core';
import { CharacterArt } from '../../art/components/character-art/character-art';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend/hud-legend.service';
import { CutoutWord } from '../../shared/components/cutout-word/cutout-word';
import { HeroMenu } from './components/hero-menu/hero-menu';

/** Start screen: title, tagline and main menu. */
@Component({
  selector: 'app-home',
  imports: [CharacterArt, CutoutWord, HeroMenu],
  templateUrl: './home.screen.html',
  styleUrl: './home.screen.scss',
})
export class HomeScreen {
  private readonly legend = inject(HudLegendService);

  constructor() {
    this.legend.show(() => [HINT.select, HINT.confirm]);
  }
}
