import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GENERATED_ART } from '../../art/art.generated';
import { CharacterArt } from '../../art/character-art/character-art';
import { CutoutWord } from '../../shared/cutout-word/cutout-word';
import { HeroMenu } from './hero-menu/hero-menu';

/** Pantalla inicial: título, tagline y menú principal. */
@Component({
  selector: 'app-home',
  imports: [CharacterArt, CutoutWord, HeroMenu],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  // Con el fondo compartido y home.webp, el personaje va aparte; si falta
  // alguno, el fondo usa main.webp, que ya lo trae.
  protected readonly hasArt = !!(GENERATED_ART.background && GENERATED_ART.characters.home);
}
