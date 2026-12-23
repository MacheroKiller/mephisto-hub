import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CutoutWord } from '../cutout-word/cutout-word';

/** Shared header: kicker, cut-out title, rule and ESC · BACK. */
@Component({
  selector: 'app-screen-header',
  imports: [CutoutWord, RouterLink],
  templateUrl: './screen-header.html',
  styleUrl: './screen-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenHeader {
  readonly kicker = input.required<string>();
  readonly title = input.required<string>();
  readonly titleId = input('screen-title');
  readonly seed = input(0);
}
