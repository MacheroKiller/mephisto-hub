import { Component, computed, input } from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { User } from '../../../core/models/user.model';

const COLOR_COUNT = 5;

/** Initials of a user, or an empty outline when nobody is assigned. */
@Component({
  selector: 'app-avatar',
  imports: [Icon],
  template: `@if (user()) {
      {{ initials() }}
    } @else {
      <app-icon name="person" [size]="18" />
    }`,
  styleUrl: './avatar.scss',
  host: {
    role: 'img',
    '[class]': 'colorClass()',
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'label()',
  },
})
export class Avatar {
  readonly user = input<User>();
  readonly emptyLabel = input('Unassigned');

  protected readonly label = computed(
    () => this.user()?.displayName ?? this.emptyLabel(),
  );

  /** First letter of the first and last words, or the first two of one word. */
  protected readonly initials = computed(() => {
    const words = this.label()
      .split(/[\s._-]+/)
      .filter(Boolean);
    const letters =
      words.length > 1
        ? [[...words[0]][0], [...words[words.length - 1]][0]]
        : [...(words[0] ?? '')].slice(0, 2);
    return letters.join('').toUpperCase();
  });

  protected readonly colorClass = computed(() => {
    const user = this.user();
    return user ? `avatar--color-${user.id % COLOR_COUNT}` : 'avatar--empty';
  });
}
