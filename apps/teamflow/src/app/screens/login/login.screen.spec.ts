import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authInterceptor } from '../../core/interceptors/auth.interceptor';
import { AuthService } from '../../core/services/auth/auth.service';
import { EntryOptionsService } from '../../core/services/entry-options/entry-options.service';
import { testToken } from '../../core/utils/testing-token.util';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { LoginScreen } from './login.screen';

@Component({ template: '' })
class Page {}

async function openLogin(url = '/login', canRecover?: boolean) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'login', component: LoginScreen },
        { path: '**', component: Page },
      ]),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      provideIcons(TEAMFLOW_ICONS),
      {
        provide: EntryOptionsService,
        useValue: { canRecover: signal(canRecover) },
      },
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  const page = harness.routeNativeElement as HTMLElement;

  return {
    harness,
    page,
    router: TestBed.inject(Router),
    async submit(status: number) {
      for (const input of page.querySelectorAll('input')) {
        input.value = 'alice';
        input.dispatchEvent(new Event('input'));
      }
      page.querySelector('form')?.dispatchEvent(new Event('submit'));
      const request = await vi.waitFor(() =>
        TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/login'),
      );
      if (status === 200) request.flush({ token: testToken(60) });
      else request.flush(null, { status, statusText: 'x' });
      await harness.fixture.whenStable();
    },
  };
}

describe('LoginScreen', () => {
  beforeEach(() => localStorage.clear());

  it('says the password is wrong on a 401, not that the session expired', async () => {
    const { page, submit } = await openLogin();
    await submit(401);
    expect(page.textContent).toContain('Incorrect username or password');
    expect(page.textContent).not.toContain('Your session expired');
  });

  it.each([true, false, undefined])(
    'offers the recovery only when the server has it: %s',
    async (canRecover) => {
      const { page } = await openLogin('/login', canRecover);
      const link = page.querySelector('[href="/forgot-password"]');
      expect(link !== null).toBe(canRecover === true);
    },
  );

  it('asks for the empty fields without calling the server', async () => {
    const { page, harness } = await openLogin();
    page.querySelector('form')?.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(page.textContent).toContain('Enter your username');
    expect(page.textContent).toContain('Enter your password');
    TestBed.inject(HttpTestingController).expectNone('/api/v1/auth/login');
  });

  it('does not blame the password when the server fails', async () => {
    const { page, submit } = await openLogin();
    await submit(500);
    expect(page.textContent).toContain('Could not log in. Try again.');
  });

  it('asks to wait after too many attempts', async () => {
    const { page, submit } = await openLogin();
    await submit(429);
    expect(page.textContent).toContain('Too many failed attempts');
  });

  it('says that the session expired, until a login fails', async () => {
    localStorage.setItem('teamflow-auth-token', testToken(-1));
    const { page, harness, submit } = await openLogin();
    TestBed.inject(AuthService).hasSession();
    await harness.fixture.whenStable();
    expect(page.textContent).toContain('Your session expired');

    await submit(401);
    expect(page.textContent).not.toContain('Your session expired');
  });

  it.each([
    ['/login', '/'],
    ['/login?returnUrl=%2Fstories%2F42', '/stories/42'],
    ['/login?returnUrl=%2F%2Fevil.example', '/'],
    ['/login?returnUrl=https:%2F%2Fevil.example', '/'],
  ])('from %s goes to %s', async (from, to) => {
    const { router, submit } = await openLogin(from);
    await submit(200);
    await vi.waitFor(() => expect(router.url).toBe(to));
  });
});
