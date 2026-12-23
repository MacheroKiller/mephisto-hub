import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SCREENS } from '../../core/screens';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { About } from '../../features/about/about';

/** Pantalla About (contenido provisional hasta su rediseño). */
@Component({
  selector: 'app-about-screen',
  imports: [ScreenHeader, About],
  templateUrl: './about.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutScreen {
  protected readonly screen = SCREENS.about;
}
