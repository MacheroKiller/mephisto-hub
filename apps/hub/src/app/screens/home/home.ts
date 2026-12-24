import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GENERATED_ART } from '../../art/art.generated';
import { CharacterArt } from '../../art/character-art/character-art';
import { HINT, HudLegend } from '../../core/hud-legend.service';
import { CutoutWord } from '../../shared/cutout-word/cutout-word';
import { HeroMenu } from './hero-menu/hero-menu';

/** Start screen: title, tagline and main menu. */
@Component({
  selector: 'app-home',
  imports: [CharacterArt, CutoutWord, HeroMenu],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  // With the shared background and home.webp, the character is separate; if
  // either is missing, the background uses main.webp, which includes it.
  protected readonly hasArt = !!(GENERATED_ART.background && GENERATED_ART.characters.home);

  private readonly legend = inject(HudLegend);

  constructor() {
    this.legend.show(() => [HINT.select, HINT.confirm]);
  }
}
