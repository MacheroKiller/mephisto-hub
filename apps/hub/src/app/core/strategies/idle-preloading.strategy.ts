import { Service } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, mergeMap } from 'rxjs';
import { runWhenIdle } from '../utils/run-when-idle.util';

/** Fires once the page is idle (see runWhenIdle); shared by every route. */
const idle$ = new Observable<void>((subscriber) => {
  runWhenIdle(() => {
    subscriber.next();
    subscriber.complete();
  });
});

/**
 * Preloads every lazy screen, like PreloadAllModules, but only after the
 * page is idle: its code and data come first.
 */
@Service()
export class IdlePreloadingStrategy implements PreloadingStrategy {
  preload(_route: Route, load: () => Observable<unknown>): Observable<unknown> {
    return idle$.pipe(mergeMap(() => load()));
  }
}
