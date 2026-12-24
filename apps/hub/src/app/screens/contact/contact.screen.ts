import { Component, DestroyRef, ElementRef, inject, signal, viewChildren } from '@angular/core';
import { CharacterArtComponent } from '../../art/components/character-art/character-art.component';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend.service';
import { SCREENS } from '../../core/config/screens.config';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ScreenHeaderComponent } from '../../shared/components/screen-header/screen-header.component';
import { ScrollHintComponent } from '../../shared/components/scroll-hint/scroll-hint.component';
import { SelectionNav } from '../../shared/utils/selection-nav.util';
import { CHANNELS, EMAIL } from './contact.data';

/** How long the Copy button reads "Copied". */
const COPIED_MS = 2000;

/**
 * Gap between clearing the status region and writing the message, so the DOM
 * sees the empty text first and a repeated message is read out again.
 */
const ANNOUNCE_GAP_MS = 100;

/**
 * Contact screen: the three channels as a selection list (↑ ↓ or the
 * pointer select, Enter or a click opens), plus Copy for the email address.
 */
@Component({
  selector: 'app-contact-screen',
  imports: [CharacterArtComponent, ScreenHeaderComponent, ScrollHintComponent, IconComponent],
  templateUrl: './contact.screen.html',
  styleUrl: './contact.screen.scss',
  host: { '(document:keydown)': 'nav.onKeydown($event)' },
})
export class ContactScreen {
  protected readonly screen = SCREENS.contact;
  protected readonly channels = CHANNELS;
  protected readonly year = new Date().getFullYear();

  private readonly legend = inject(HudLegendService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('channelLink');

  protected readonly nav = new SelectionNav({
    items: this.links,
    enabled: () => this.isListOnScreen(),
  });

  protected readonly copied = signal(false);
  /** Read out by the status region. */
  protected readonly announcement = signal('');
  private copiedTimer?: ReturnType<typeof setTimeout>;
  private announceTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.legend.show(() => [HINT.select, HINT.confirm]);
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.copiedTimer);
      clearTimeout(this.announceTimer);
    });
  }

  protected async copyEmail(value: HTMLElement): Promise<void> {
    clearTimeout(this.copiedTimer);
    try {
      await navigator.clipboard.writeText(EMAIL);
      this.copied.set(true);
      this.announce('Email address copied');
      this.copiedTimer = setTimeout(() => this.copied.set(false), COPIED_MS);
    } catch {
      // No clipboard access (permission, insecure context, old browser):
      // the address is left selected so it can be copied by hand.
      this.copied.set(false);
      getSelection()?.selectAllChildren(value);
      this.announce('Could not copy: the email address is selected');
    }
  }

  // The same message twice in a row must still be read out. A microtask runs
  // before Angular renders the empty text, so the DOM would never change.
  private announce(message: string): void {
    clearTimeout(this.announceTimer);
    this.announcement.set('');
    this.announceTimer = setTimeout(() => this.announcement.set(message), ANNOUNCE_GAP_MS);
  }

  // On phones the list can be scrolled out of view: arrows then scroll the
  // page as usual.
  private isListOnScreen(): boolean {
    const first = this.links()[0]?.nativeElement.closest('ul');
    if (!first) return false;
    const box = first.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
  }
}
