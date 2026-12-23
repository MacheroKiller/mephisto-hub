import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MENU_SCREENS, SCREENS } from './screens';

/**
 * Los enlaces antiguos de la página con scroll (`/#about`, `/#registry`...)
 * llevan a la pantalla equivalente.
 */
export const legacyAnchorGuard: CanActivateFn = (route) => {
  const target = MENU_SCREENS.find((id) => id === route.fragment);
  return target ? inject(Router).parseUrl(SCREENS[target].path) : true;
};
