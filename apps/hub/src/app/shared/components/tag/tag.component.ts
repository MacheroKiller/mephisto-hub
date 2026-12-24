import { Component, input } from '@angular/core';

/**
 * - outline: framed label (About's stack, Arsenal's "used in").
 * - link: the same label as a pressable plate; wrap it in the <a>.
 * - solid: red plate (project categories).
 * - quiet: thin, muted frame (project stack).
 */
export type TagVariant = 'outline' | 'link' | 'solid' | 'quiet';

/** A small mono label. The host is the box, so a parent class can style it. */
@Component({
  selector: 'app-tag',
  template: '<ng-content />',
  styleUrl: './tag.component.scss',
  host: { '[class]': '"tag tag--" + variant()' },
})
export class TagComponent {
  readonly variant = input<TagVariant>('outline');
}
