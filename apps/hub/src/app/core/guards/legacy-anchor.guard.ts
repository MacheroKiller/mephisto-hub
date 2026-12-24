import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MENU_SCREENS, SCREENS } from '../config/screens.config';

/**
 * Old links from the scrolling page (`/#about`, `/#registry`...) lead to the
 * matching screen.
 */
export const legacyAnchorGuard: CanActivateFn = (route) => {
  const target = MENU_SCREENS.find((id) => id === route.fragment);
  return target ? inject(Router).parseUrl(SCREENS[target].path) : true;
};
