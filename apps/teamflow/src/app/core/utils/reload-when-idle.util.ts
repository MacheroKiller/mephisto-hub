import { HttpResourceRef } from '@angular/common/http';
import { effect, signal } from '@angular/core';

/**
 * A call that reads a resource again as soon as it is not reading. On its own,
 * `reload` does nothing during the first read, which may already be old.
 */
export function reloadWhenIdle<T>(resource: HttpResourceRef<T>): () => void {
  const isOld = signal(false);
  effect(() => {
    if (!isOld() || resource.isLoading()) return;
    isOld.set(false);
    resource.reload();
  });
  return () => isOld.set(true);
}
