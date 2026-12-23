import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SCREENS } from '../../core/screens';
import { CharacterArt } from '../../art/character-art/character-art';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { Experience } from '../../features/experience/experience';

/** Pantalla Experience (contenido provisional hasta su rediseño). */
@Component({
  selector: 'app-experience-screen',
  imports: [CharacterArt, ScreenHeader, Experience],
  templateUrl: './experience.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExperienceScreen {
  protected readonly screen = SCREENS.experience;
}
