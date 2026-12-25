import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { testToken } from '../../utils/testing-token.util';
import { AuthService } from './auth.service';

const STORAGE_KEY = 'teamflow-auth-token';

function setUp(stored = testToken(60)) {
  localStorage.setItem(STORAGE_KEY, stored);
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  return {
    auth: TestBed.inject(AuthService),
    backend: TestBed.inject(HttpTestingController),
  };
}

/** What another tab writes. */
function store(token: string | null) {
  dispatchEvent(
    new StorageEvent('storage', { key: STORAGE_KEY, newValue: token }),
  );
}

describe('AuthService', () => {
  beforeEach(() => localStorage.clear());

  it('goes on with the new session after changing the password', () => {
    const { auth, backend } = setUp();
    const change = {
      currentPassword: 'old one',
      newPassword: 'another long one',
      revokeTokens: false,
    };
    auth.changePassword(change).subscribe();
    const request = backend.expectOne('/api/v1/me/password');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(change);

    const renewed = testToken(120);
    request.flush({ token: renewed });
    expect(auth.token()).toBe(renewed);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(renewed);
  });

  it('enters with a new account', () => {
    const { auth, backend } = setUp('');
    const account = {
      displayName: 'Alice',
      username: 'alice',
      password: 'a long password',
    };
    auth.signUp(account).subscribe();
    backend.expectOne('/api/v1/auth/signup').flush({ token: testToken(60) });
    expect(auth.hasSession()).toBe(true);
  });

  it('takes the session that another tab renews, only of the same user', () => {
    const { auth } = setUp();
    const mine = auth.token();
    store(testToken(120, 'bob'));
    store(null);
    expect(auth.token()).toBe(mine);

    const renewed = testToken(120);
    store(renewed);
    expect(auth.token()).toBe(renewed);
  });
});
