/**
 * Any part of the element is vertically on screen. Lists that answer to the
 * arrow keys use it: once scrolled out of view, arrows scroll the page again.
 */
export function isInViewport(element: HTMLElement): boolean {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight;
}
