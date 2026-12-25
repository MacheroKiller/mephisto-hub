import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authGuard } from '../../guards/auth.guard';
import { guestGuard } from '../../guards/guest.guard';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { AuthService } from './auth.service';
import { testToken } from '../../utils/testing-token.util';

const STORAGE_KEY = 'teamflow-auth-token';

@Component({ template: '' })
class Page {}

/** The guards, the interceptor and the service together. */
async function open(url: string, storedToken?: string) {
  if (storedToken) localStorage.setItem(STORAGE_KEY, storedToken);

  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'login', component: Page, canActivate: [guestGuard] },
        { path: '', component: Page, canActivate: [authGuard] },
        { path: 'stories/:id', component: Page, canActivate: [authGuard] },
        { path: '**', redirectTo: '' },
      ]),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
    ],
  });

  await RouterTestingHarness.create(url);
  return {
    auth: TestBed.inject(AuthService),
    router: TestBed.inject(Router),
    http: TestBed.inject(HttpClient),
    backend: TestBed.inject(HttpTestingController),
  };
}

describe('session', () => {
  beforeEach(() => localStorage.clear());

  it('asks for the login without a token', async () => {
    const { router, auth } = await open('/');
    expect(router.url).toBe('/login');
    expect(auth.sessionExpired()).toBe(false);
  });

  it('remembers the page that asked for the login', async () => {
    const { router } = await open('/stories/42');
    expect(router.url).toBe('/login?returnUrl=%2Fstories%2F42');
  });

  it.each([
    ['expired', testToken(-1)],
    ['malformed', 'hello'],
  ])('rejects and forgets an %s token', async (_name, token) => {
    const { router, auth } = await open('/', token);
    expect(router.url).toBe('/login');
    expect(auth.sessionExpired()).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('opens the app with a valid token, and skips the login', async () => {
    const { router } = await open('/login', testToken(60));
    expect(router.url).toBe('/');
  });

  it('sends unknown addresses to the home page', async () => {
    const { router } = await open('/nope', testToken(60));
    expect(router.url).toBe('/');
  });

  it('closes the session when the API answers 401', async () => {
    const token = testToken(60);
    const { router, auth, http, backend } = await open('/stories/42', token);

    http.get('/api/v1/stories').subscribe({ error: () => undefined });
    const request = backend.expectOne('/api/v1/stories');
    expect(request.request.headers.get('Authorization')).toBe(
      `Bearer ${token}`,
    );
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() =>
      expect(router.url).toBe('/login?returnUrl=%2Fstories%2F42'),
    );

    expect(auth.sessionExpired()).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it.each([400, 404, 500])('keeps the session on a %i', async (status) => {
    const { router, auth, http, backend } = await open('/', testToken(60));

    http.get('/api/v1/stories').subscribe({ error: () => undefined });
    backend
      .expectOne('/api/v1/stories')
      .flush(null, { status, statusText: 'x' });

    expect(auth.token()).not.toBeNull();
    expect(router.url).toBe('/');
  });

  it('ignores a late 401 from an earlier session', async () => {
    const { auth, http, backend } = await open('/', testToken(60));
    http.get('/api/v1/stories').subscribe({ error: () => undefined });
    const late = backend.expectOne('/api/v1/stories');

    auth.login('alice', 'pw').subscribe();
    backend.expectOne('/api/v1/auth/login').flush({ token: testToken(120) });
    late.flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.token()).not.toBeNull();
  });

  it('sends the token neither to other sites nor to the login', async () => {
    const { auth, http, backend } = await open('/', testToken(60));

    http.get('https://other.example/api/x').subscribe();
    auth.login('alice', 'wrong').subscribe({ error: () => undefined });

    const other = backend.expectOne('https://other.example/api/x');
    const login = backend.expectOne('/api/v1/auth/login');
    expect(other.request.headers.has('Authorization')).toBe(false);
    expect(login.request.headers.has('Authorization')).toBe(false);

    login.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.sessionExpired()).toBe(false);
  });

  it('logs out without the expired notice', async () => {
    const { router, auth } = await open('/', testToken(60));

    auth.logout();
    await vi.waitFor(() => expect(router.url).toBe('/login'));

    expect(auth.sessionExpired()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
