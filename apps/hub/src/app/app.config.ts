import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  PreloadAllModules,
  TitleStrategy,
  provideRouter,
  withPreloading,
} from '@angular/router';
import { appRoutes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient } from '@angular/common/http';
import { HubTitleStrategy } from './core/hub-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Las pantallas diferidas se descargan cuando el navegador queda libre.
    provideRouter(appRoutes, withPreloading(PreloadAllModules)),
    { provide: TitleStrategy, useClass: HubTitleStrategy },
    provideAnimationsAsync(),
    provideHttpClient(),
  ],
};
