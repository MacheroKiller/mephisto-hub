import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { firstError } from '../../../core/utils/first-error.util';

@Component({
  selector: 'app-email-field',
  imports: [FormField],
  template: `<div class="tf-field">
    <label class="tf-field__label" [attr.for]="fieldId()">{{ label() }}</label>
    <input
      class="tf-field__control"
      type="email"
      autocomplete="email"
      autocapitalize="none"
      spellcheck="false"
      [id]="fieldId()"
      [attr.aria-describedby]="fieldId() + '-note'"
      [attr.aria-invalid]="error() !== null"
      [formField]="field()"
    />
    <span
      [class]="error() ? 'tf-field__error' : 'tf-field__hint'"
      [id]="fieldId() + '-note'"
      >{{ error() ?? hint() }}</span
    >
  </div>`,
})
export class EmailField {
  readonly field = input.required<FieldTree<string>>();
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  /** What it is for, until there is something wrong with it. */
  readonly hint = input<string | null>(null);

  protected readonly error = computed(() => firstError(this.field()()));
}
