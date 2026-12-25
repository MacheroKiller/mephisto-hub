import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpStatusCode,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { AuthService, LOGIN_ENDPOINT } from '../services/auth/auth.service';

/** Sends the token to our own API and closes the session when it rejects it. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Kept in a variable because the response arrives outside the injection context.
  const authService = inject(AuthService);
  const token = authService.token();

  // A 401 from the login means a wrong password, not an expired session.
  if (!token || !req.url.startsWith('/api/') || req.url === LOGIN_ENDPOINT) {
    return next(req);
  }

  return next(
    req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }),
  ).pipe(
    tap({
      error: (error: unknown) => {
        if (
          error instanceof HttpErrorResponse &&
          error.status === HttpStatusCode.Unauthorized
        ) {
          authService.expireSession(token);
        }
      },
    }),
  );
};
