import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SCREENS } from '../../core/screens';
import { CharacterArt } from '../../art/character-art/character-art';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { ScrollHint } from '../../shared/scroll-hint/scroll-hint';
import { Contact } from '../../features/contact/contact';

/** Contact screen (temporary content until its redesign). */
@Component({
  selector: 'app-contact-screen',
  imports: [CharacterArt, ScreenHeader, Contact, ScrollHint],
  templateUrl: './contact.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactScreen {
  protected readonly screen = SCREENS.contact;
}
