import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SCREENS } from '../../core/screens';
import { CharacterArt } from '../../art/character-art/character-art';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { Contact } from '../../features/contact/contact';

/** Pantalla Contact (contenido provisional hasta su rediseño). */
@Component({
  selector: 'app-contact-screen',
  imports: [CharacterArt, ScreenHeader, Contact],
  templateUrl: './contact.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactScreen {
  protected readonly screen = SCREENS.contact;
}
