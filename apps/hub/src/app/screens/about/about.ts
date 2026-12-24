import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CharacterArt } from '../../art/character-art/character-art';
import { HINT, HudLegend } from '../../core/hud-legend.service';
import { isForeignShortcut } from '../../core/keyboard';
import { SCREENS } from '../../core/screens';
import { Icon } from '../../shared/icon/icon';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { ScrollHint } from '../../shared/scroll-hint/scroll-hint';
import { ARSENAL } from '../experience/arsenal/arsenal.data';

/** About screen: profile text on the left, character on the right. */
@Component({
  selector: 'app-about-screen',
  imports: [CharacterArt, ScreenHeader, RouterLink, Icon, ScrollHint],
  templateUrl: './about.html',
  styleUrl: './about.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
})
export class AboutScreen {
  protected readonly screen = SCREENS.about;

  // Tech tags come from ARSENAL's MAIN tier, so both screens stay in sync.
  protected readonly stack = ARSENAL.filter((item) => item.tier === 'main').map(
    (item) => item.name,
  );

  private readonly scrollHint = viewChild.required(ScrollHint);

  private readonly legend = inject(HudLegend);

  constructor() {
    this.legend.show(() => (this.scrollHint().scrollable() ? [HINT.scroll] : []));
  }

  // ↑ ↓ scroll the text when it does not fit (desktop); otherwise the keys
  // keep their default behaviour.
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (isForeignShortcut(event)) return;
    if (this.scrollHint().scrollStep(event.key === 'ArrowDown' ? 1 : -1)) {
      event.preventDefault();
    }
  }
}
