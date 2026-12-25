import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { tap } from 'rxjs';
import { API } from '../../constants/api.constant';
import { isTokenUsable } from '../../utils/is-token-usable.util';

const TOKEN_STORAGE_KEY = 'teamflow-auth-token';

export const LOGIN_ENDPOINT = `${API}/auth/login`;

interface LoginRequest {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
}

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly storedToken = signal(
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  readonly token = this.storedToken.asReadonly();

  private readonly expired = signal(false);
  /** True when the login appears because the session ended on its own. */
  readonly sessionExpired = this.expired.asReadonly();

  login(username: string, password: string) {
    return this.http
      .post<LoginResponse>(LOGIN_ENDPOINT, {
        username,
        password,
      } satisfies LoginRequest)
      .pipe(
        tap((response) => {
          this.storedToken.set(response.token);
          this.expired.set(false);
          localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
        }),
      );
  }

  logout(): void {
    this.clearToken();
    this.expired.set(false);
    this.router.navigateByUrl('/login');
  }

  /** Also discards a stored token that is no longer usable. */
  hasSession(): boolean {
    const token = this.storedToken();
    if (token === null) return false;
    if (isTokenUsable(token)) return true;

    this.clearToken();
    this.expired.set(true);
    return false;
  }

  /**
   * Ends the session that used `rejectedToken`. A late response from an earlier
   * session must not close the current one.
   */
  expireSession(rejectedToken: string): void {
    if (this.storedToken() !== rejectedToken) return;

    this.clearToken();
    this.expired.set(true);
    this.router.navigateByUrl(this.loginUrlTree(this.router.url));
  }

  loginUrlTree(returnUrl: string): UrlTree {
    return this.router.createUrlTree(['/login'], {
      queryParams: returnUrl === '/' ? {} : { returnUrl },
    });
  }

  private clearToken(): void {
    this.storedToken.set(null);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}
