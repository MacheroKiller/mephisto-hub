import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

/** Keeps the login for people without a session. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).hasSession() || inject(Router).createUrlTree(['/']);
