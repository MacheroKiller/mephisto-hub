// Shared rules for the Hub's keyboard shortcuts.

/** The shortcut is not ours: it has modifiers or text is being typed. */
export function shouldIgnoreShortcut(event: KeyboardEvent): boolean {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return true;
  }
  const target = event.target;
  return (
    target instanceof HTMLElement &&
    !!target.closest('input, select, textarea, [contenteditable]')
  );
}

/** The target has its own Enter action (link, button...). */
export function hasOwnEnterAction(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    !!target.closest('a, button, summary, [tabindex]:not([tabindex="-1"])')
  );
}
