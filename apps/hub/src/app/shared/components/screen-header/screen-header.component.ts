import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CutoutWordComponent } from '../cutout-word/cutout-word.component';

/** Shared header: kicker, cut-out title, rule and ESC · BACK. */
@Component({
  selector: 'app-screen-header',
  imports: [CutoutWordComponent, RouterLink],
  templateUrl: './screen-header.component.html',
  styleUrl: './screen-header.component.scss',
})
export class ScreenHeaderComponent {
  readonly kicker = input.required<string>();
  readonly title = input.required<string>();
  readonly seed = input(0);
}
