import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { testToken } from '../../../utils/testing-token.util';
import { TEAMFLOW_ICONS } from '../../../constants/icons.constant';
import { AuthService } from '../../../services/auth/auth.service';
import { EmailService } from '../../../services/email/email.service';
import { AppHeader } from './app-header';

@Component({ template: '' })
class Page {}

describe('AppHeader', () => {
  it.each([
    ['with the user', 200],
    ['even when the user cannot be loaded', 500],
  ])('logs out from the account menu, %s', async (_, status) => {
    localStorage.setItem('teamflow-auth-token', testToken(60));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideIcons(TEAMFLOW_ICONS),
        { provide: EmailService, useValue: { current: signal(null) } },
      ],
    });
    const logout = vi
      .spyOn(TestBed.inject(AuthService), 'logout')
      .mockReturnValue();
    const fixture = TestBed.createComponent(AppHeader);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/me')
      .flush(
        status === 200
          ? { id: 5, username: 'maya', displayName: 'Maya Chen' }
          : null,
        { status, statusText: 'x' },
      );
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLElement>('[aria-label="Account"]')?.click();
    await fixture.whenStable();
    const menu = document.querySelector('[role=menu]');
    expect(menu?.textContent?.includes('Maya Chen')).toBe(status === 200);
    const items = [...(menu?.querySelectorAll('button') ?? [])];
    items.find((item) => item.textContent?.includes('Log out'))?.click();

    expect(logout).toHaveBeenCalledOnce();
  });

  it.each([
    ['/', 'Board'],
    ['/stories/42', 'Board'],
    ['/backlog', 'Backlog'],
    ['/backlog/stories/42', 'Backlog'],
    ['/backlog/archived', 'Backlog'],
    ['/sprints', 'Sprints'],
    ['/sprints/7/stories/42', 'Sprints'],
    ['/tokens', undefined],
  ])('at %s marks %s as the current screen', async (url, label) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: Page }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideIcons(TEAMFLOW_ICONS),
        { provide: EmailService, useValue: { current: signal(null) } },
      ],
    });
    await TestBed.inject(Router).navigateByUrl(url);
    const fixture = TestBed.createComponent(AppHeader);
    fixture.detectChanges();
    const current = (fixture.nativeElement as HTMLElement).querySelectorAll(
      'nav [aria-current=page]',
    );
    expect([...current].map((link) => link.textContent?.trim())).toEqual(
      label ? [label] : [],
    );
  });
});
