import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SCREENS } from '../../core/screens';
import { CharacterArt } from '../../art/character-art/character-art';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { About } from '../../features/about/about';

/** Pantalla About (contenido provisional hasta su rediseño). */
@Component({
  selector: 'app-about-screen',
  imports: [CharacterArt, ScreenHeader, About],
  templateUrl: './about.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutScreen {
  protected readonly screen = SCREENS.about;
}
