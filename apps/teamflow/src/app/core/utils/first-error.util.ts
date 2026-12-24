import { FieldState } from '@angular/forms/signals';

/** The message to show under a field: none until the user has left it. */
export function firstError(field: FieldState<unknown>): string | null {
  if (!field.touched()) return null;
  return field.errors()[0]?.message ?? null;
}
