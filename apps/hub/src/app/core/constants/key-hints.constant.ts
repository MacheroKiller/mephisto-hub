import { KeyHint } from '../models/key-hint.model';

/** Entries of the HUD key legend. */
export const HINT = {
  select: { keys: '↑↓', label: 'Select' },
  scroll: { keys: '↑↓', label: 'Scroll' },
  confirm: { keys: 'Enter', label: 'Confirm' },
  tab: { keys: '←→', label: 'Tab' },
  selectSide: { keys: '←→', label: 'Select' },
} satisfies Record<string, KeyHint>;
