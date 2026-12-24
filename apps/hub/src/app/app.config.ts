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
import { SettledPreloading } from './core/settled-preloading';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient } from '@angular/common/http';
import { HubTitleStrategy } from './core/hub-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The initial navigation finishes before the first render, so the screen
    // paints together with the shell in a single pass. Lazy screens download
    // afterwards, once the browser is idle.
    provideRouter(
      appRoutes,
      withEnabledBlockingInitialNavigation(),
      withPreloading(SettledPreloading),
    ),
    { provide: TitleStrategy, useClass: HubTitleStrategy },
    provideAnimationsAsync(),
    provideHttpClient(),
  ],
};
