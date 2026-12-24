import {
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CharacterArtComponent } from '../../art/components/character-art/character-art.component';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend.service';
import { shouldIgnoreShortcut } from '../../core/utils/keyboard-shortcuts.util';
import { SCREENS } from '../../core/config/screens.config';
import { ScreenHeaderComponent } from '../../shared/components/screen-header/screen-header.component';
import { ScrollHintComponent } from '../../shared/components/scroll-hint/scroll-hint.component';
import { ArsenalComponent } from './components/arsenal/arsenal.component';
import { MissionsComponent } from './components/missions/missions.component';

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
  imports: [
    CharacterArtComponent,
    ScreenHeaderComponent,
    MissionsComponent,
    ArsenalComponent,
    ScrollHintComponent,
  ],
  templateUrl: './experience.screen.html',
  styleUrl: './experience.screen.scss',
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
})
export class ExperienceScreen {
  protected readonly screen = SCREENS.experience;
  protected readonly tabs = TABS;
  protected readonly tab = signal<TabId>('missions');

  private readonly tabButtons = viewChildren<ElementRef<HTMLElement>>('tabButton');
  private readonly scrollHint = viewChild.required(ScrollHintComponent);

  private readonly legend = inject(HudLegendService);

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
    // ↑ ↓ belong to the scroll hint (Missions) or to Arsenal's list.
    if (shouldIgnoreShortcut(event)) return;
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
