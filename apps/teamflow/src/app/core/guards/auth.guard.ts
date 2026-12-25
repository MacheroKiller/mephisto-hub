import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).hasSession() ||
  inject(AuthService).loginUrlTree(state.url);
