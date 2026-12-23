import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  PreloadAllModules,
  TitleStrategy,
  provideRouter,
  withEnabledBlockingInitialNavigation,
  withPreloading,
} from '@angular/router';
import { appRoutes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient } from '@angular/common/http';
import { HubTitleStrategy } from './core/hub-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // La navegación inicial termina antes del primer render: la pantalla se
    // pinta junto con el shell, en una sola pasada. Las pantallas diferidas
    // se descargan después, cuando el navegador queda libre.
    provideRouter(
      appRoutes,
      withEnabledBlockingInitialNavigation(),
      withPreloading(PreloadAllModules),
    ),
    { provide: TitleStrategy, useClass: HubTitleStrategy },
    provideAnimationsAsync(),
    provideHttpClient(),
  ],
};
