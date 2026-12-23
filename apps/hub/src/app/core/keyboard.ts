// Reglas comunes de los atajos del Hub.

/** El atajo no es nuestro: lleva modificadores o se está escribiendo texto. */
export function isForeignShortcut(event: KeyboardEvent): boolean {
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

/** El objetivo tiene su propia acción con Enter (enlace, botón...). */
export function isInteractive(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    !!target.closest('a, button, summary, [tabindex]:not([tabindex="-1"])')
  );
}
