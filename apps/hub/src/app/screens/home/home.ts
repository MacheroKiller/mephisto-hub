import { Component, inject } from '@angular/core';
import { CharacterArt } from '../../art/character-art/character-art';
import { HINT, HudLegendService } from '../../core/services/hud-legend.service';
import { CutoutWord } from '../../shared/cutout-word/cutout-word';
import { HeroMenu } from './hero-menu/hero-menu';

/** Start screen: title, tagline and main menu. */
@Component({
  selector: 'app-home',
  imports: [CharacterArt, CutoutWord, HeroMenu],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly legend = inject(HudLegendService);

  constructor() {
    this.legend.show(() => [HINT.select, HINT.confirm]);
  }
}
