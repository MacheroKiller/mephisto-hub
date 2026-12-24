/** Quiet time after the last `scroll` event that counts as the end (Safari). */
const SCROLL_END_DELAY_MS = 120;

/**
 * Calls `callback` when scrolling of `element` stops. Uses `scrollend` where
 * the browser has it; Safari does not, so there it waits for `scroll` events
 * to pause. Returns a function that removes the listeners.
 */
export function onScrollEnd(element: HTMLElement, callback: () => void): () => void {
  if ('onscrollend' in window) {
    element.addEventListener('scrollend', callback);
    return () => element.removeEventListener('scrollend', callback);
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = () => {
    clearTimeout(timer);
    timer = setTimeout(callback, SCROLL_END_DELAY_MS);
  };
  element.addEventListener('scroll', debounced, { passive: true });
  return () => {
    clearTimeout(timer);
    element.removeEventListener('scroll', debounced);
  };
}
