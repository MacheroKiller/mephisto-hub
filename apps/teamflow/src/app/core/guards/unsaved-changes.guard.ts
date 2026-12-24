import { CanDeactivateFn } from '@angular/router';

export interface CanLeave {
  /** False, or a promise of it, keeps the user where they are. */
  canLeave(): boolean | Promise<boolean>;
}

/** Lets a screen ask before the user loses what they wrote. */
export const unsavedChangesGuard: CanDeactivateFn<CanLeave> = (screen) =>
  screen.canLeave();
