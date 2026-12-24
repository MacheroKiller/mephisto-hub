import { Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, mergeMap } from 'rxjs';
import { whenSettled } from './when-settled';

/** The page has settled (see whenSettled); shared by every route. */
const settled$ = new Observable<void>((subscriber) => {
  whenSettled(() => {
    subscriber.next();
    subscriber.complete();
  });
});

/**
 * Preloads every lazy screen, like PreloadAllModules, but only after the
 * first screen has settled: its code and data come first.
 */
@Injectable({ providedIn: 'root' })
export class SettledPreloading implements PreloadingStrategy {
  preload(_route: Route, load: () => Observable<unknown>): Observable<unknown> {
    return settled$.pipe(mergeMap(() => load()));
  }
}
