import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { firstError } from '../../../core/utils/first-error.util';

/** The 6 digits of an email. Phones offer them above the keyboard. */
@Component({
  selector: 'app-code-field',
  imports: [FormField],
  template: `<div class="tf-field">
    <label class="tf-field__label" [attr.for]="fieldId()">Code</label>
    <input
      class="code-field__control tf-field__control"
      inputmode="numeric"
      autocomplete="one-time-code"
      placeholder="000000"
      [id]="fieldId()"
      [attr.aria-describedby]="fieldId() + '-note'"
      [attr.aria-invalid]="error() !== null"
      [formField]="field()"
    />
    <span
      [class]="error() ? 'tf-field__error' : 'tf-field__hint'"
      [id]="fieldId() + '-note'"
      >{{ error() ?? 'The 6 digits last 10 minutes.' }}</span
    >
  </div>`,
  styleUrl: './code-field.scss',
})
export class CodeField {
  readonly field = input.required<FieldTree<string>>();
  readonly fieldId = input.required<string>();

  protected readonly error = computed(() => firstError(this.field()()));
}
