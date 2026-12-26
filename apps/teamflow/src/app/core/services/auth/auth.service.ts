import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API } from '../../constants/api.constant';
import { isTokenUsable } from '../../utils/is-token-usable.util';
import { readSession } from '../../utils/read-session.util';

const TOKEN_STORAGE_KEY = 'teamflow-auth-token';

export const LOGIN_ENDPOINT = `${API}/auth/login`;

interface LoginRequest {
  username: string;
  password: string;
}

export interface NewAccount extends LoginRequest {
  displayName: string;
  /** Not asked when the server cannot send emails. */
  email?: string;
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
  revokeTokens: boolean;
}

export interface Recovery {
  email: string;
  code: string;
  newPassword: string;
  revokeTokens: boolean;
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
  /** Unlike the token, it stays the same when the password changes. */
  readonly isOpen = computed(() => this.storedToken() !== null);

  private readonly expired = signal(false);
  /** True when the login appears because the session ended on its own. */
  readonly sessionExpired = this.expired.asReadonly();

  constructor() {
    // Changing the password in another tab renews the session of all of them.
    addEventListener('storage', ({ key, newValue }) => {
      const current = this.storedToken();
      if (key !== TOKEN_STORAGE_KEY || !newValue || !current) return;
      const user = readSession(current)?.username;
      if (user && user === readSession(newValue)?.username) {
        this.storedToken.set(newValue);
      }
    });
  }

  login(username: string, password: string): Observable<LoginResponse> {
    return this.open(
      this.http.post<LoginResponse>(LOGIN_ENDPOINT, {
        username,
        password,
      } satisfies LoginRequest),
    );
  }

  /** The new account is already in. */
  signUp(account: NewAccount): Observable<LoginResponse> {
    return this.open(
      this.http.post<LoginResponse>(`${API}/auth/signup`, account),
    );
  }

  /** The other sessions close; this one goes on with another token. */
  changePassword(change: PasswordChange): Observable<LoginResponse> {
    return this.open(
      this.http.put<LoginResponse>(`${API}/me/password`, change),
    );
  }

  /** Its answer never tells whether that email has an account. */
  askForRecovery(email: string): Observable<unknown> {
    return this.http.post(`${API}/auth/recovery`, { email });
  }

  /** Every other session closes, and a new one opens here. */
  recover(recovery: Recovery): Observable<LoginResponse> {
    return this.open(
      this.http.post<LoginResponse>(`${API}/auth/recovery/password`, recovery),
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

  private open(request: Observable<LoginResponse>): Observable<LoginResponse> {
    return request.pipe(
      tap(({ token }) => {
        this.storedToken.set(token);
        this.expired.set(false);
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      }),
    );
  }

  private clearToken(): void {
    this.storedToken.set(null);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}
