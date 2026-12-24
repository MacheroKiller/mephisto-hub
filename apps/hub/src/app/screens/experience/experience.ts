import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CharacterArt } from '../../art/character-art/character-art';
import { HINT, HudLegend } from '../../core/hud-legend.service';
import { isForeignShortcut } from '../../core/keyboard';
import { SCREENS } from '../../core/screens';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { ScrollHint } from '../../shared/scroll-hint/scroll-hint';
import { Arsenal } from './arsenal/arsenal';
import { Missions } from './missions/missions';

type TabId = 'missions' | 'arsenal';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'missions', label: 'Missions' },
  { id: 'arsenal', label: 'Arsenal' },
];

/**
 * Experience screen with MISSIONS and ARSENAL tabs. ← → switch tabs and, in
 * MISSIONS, ↑ ↓ scroll the content (ARSENAL uses them for its rows), wherever
 * focus is, except in text fields or with modifier keys.
 */
@Component({
  selector: 'app-experience-screen',
  imports: [CharacterArt, ScreenHeader, Missions, Arsenal, ScrollHint],
  templateUrl: './experience.html',
  styleUrl: './experience.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
})
export class ExperienceScreen {
  protected readonly screen = SCREENS.experience;
  protected readonly tabs = TABS;
  protected readonly tab = signal<TabId>('missions');

  private readonly tabButtons = viewChildren<ElementRef<HTMLElement>>('tabButton');
  private readonly scrollHint = viewChild.required(ScrollHint);

  private readonly legend = inject(HudLegend);

  constructor() {
    this.legend.show(() => {
      if (this.tab() === 'arsenal') return [HINT.select, HINT.tab];
      return this.scrollHint().scrollable() ? [HINT.scroll, HINT.tab] : [HINT.tab];
    });
  }

  protected selectTab(id: TabId): void {
    this.tab.set(id);
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (isForeignShortcut(event)) return;

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (this.tab() === 'missions' && this.scrollHint().scrollStep(direction)) {
        event.preventDefault();
      }
      return;
    }

    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const current = TABS.findIndex(({ id }) => id === this.tab());
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const next = (current + step + TABS.length) % TABS.length;

    // Like any tablist, focus follows the selection when it was on a tab. It
    // also moves there from inside the panel, which is about to be replaced.
    const focused = document.activeElement;
    const inTabs = !!focused?.closest('[role="tablist"], [role="tabpanel"]');
    this.tab.set(TABS[next].id);
    if (inTabs) this.tabButtons()[next].nativeElement.focus();
  }
}
