/** Delay after `load` so background work does not compete with the first screen. */
const IDLE_DELAY_MS = 2000;

/**
 * Runs `task` once the page has loaded, a delay has passed and the browser
 * is idle: for downloads the current screen does not need.
 */
export function runWhenIdle(task: () => void): void {
  const idle =
    window.requestIdleCallback ??
    ((callback: () => void) => window.setTimeout(callback, 0));

  const afterLoad = () => window.setTimeout(() => idle(task), IDLE_DELAY_MS);
  if (document.readyState === 'complete') afterLoad();
  else window.addEventListener('load', afterLoad, { once: true });
}
