import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CutoutWord } from '../../shared/cutout-word/cutout-word';
import { HeroMenu } from './hero-menu/hero-menu';

/** Pantalla inicial: título, tagline y menú principal. */
@Component({
  selector: 'app-home',
  imports: [CutoutWord, HeroMenu],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
