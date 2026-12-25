import { Component, computed, input, signal } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstError } from '../../../core/utils/first-error.util';

/** A password that can be read while it is written. */
@Component({
  selector: 'app-password-field',
  imports: [FormField, Icon],
  templateUrl: './password-field.html',
  styleUrl: './password-field.scss',
})
export class PasswordField {
  readonly field = input.required<FieldTree<string>>();
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  /** For the password manager of the browser. */
  readonly autocomplete = input.required<'new-password' | 'current-password'>();
  /** What it needs, until there is something wrong with it. */
  readonly hint = input<string | null>(null);

  protected readonly isShown = signal(false);
  protected readonly error = computed(() => firstError(this.field()()));
}
