import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withEnabledBlockingInitialNavigation,
  withPreloading,
} from '@angular/router';
import { appRoutes } from './app.routes';
import { IdlePreloadingStrategy } from './core/strategies/idle-preloading.strategy';
import { provideHttpClient } from '@angular/common/http';
import { HubTitleStrategy } from './core/strategies/hub-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The initial navigation finishes before the first render, so the screen
    // paints together with the shell in a single pass. Lazy screens download
    // afterwards, once the browser is idle.
    provideRouter(
      appRoutes,
      withEnabledBlockingInitialNavigation(),
      withPreloading(IdlePreloadingStrategy),
    ),
    { provide: TitleStrategy, useClass: HubTitleStrategy },
    provideHttpClient(),
  ],
};
