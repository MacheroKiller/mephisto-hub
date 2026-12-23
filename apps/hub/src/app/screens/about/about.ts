import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CharacterArt } from '../../art/character-art/character-art';
import { SCREENS } from '../../core/screens';
import { Icon } from '../../shared/icon/icon';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { ARSENAL } from '../experience/arsenal/arsenal.data';

/** About screen: profile text on the left, character on the right. */
@Component({
  selector: 'app-about-screen',
  imports: [CharacterArt, ScreenHeader, RouterLink, Icon],
  templateUrl: './about.html',
  styleUrl: './about.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutScreen {
  protected readonly screen = SCREENS.about;

  // Tech tags come from ARSENAL's MAIN tier, so both screens stay in sync.
  protected readonly stack = ARSENAL.filter((item) => item.tier === 'main').map(
    (item) => item.name,
  );
}
