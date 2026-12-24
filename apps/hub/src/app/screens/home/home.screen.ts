import { Component, inject } from '@angular/core';
import { CharacterArtComponent } from '../../art/components/character-art/character-art.component';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend.service';
import { CutoutWordComponent } from '../../shared/components/cutout-word/cutout-word.component';
import { HeroMenuComponent } from './components/hero-menu/hero-menu.component';

/** Start screen: title, tagline and main menu. */
@Component({
  selector: 'app-home',
  imports: [CharacterArtComponent, CutoutWordComponent, HeroMenuComponent],
  templateUrl: './home.screen.html',
  styleUrl: './home.screen.scss',
})
export class HomeScreen {
  private readonly legend = inject(HudLegendService);

  constructor() {
    this.legend.show(() => [HINT.select, HINT.confirm]);
  }
}
