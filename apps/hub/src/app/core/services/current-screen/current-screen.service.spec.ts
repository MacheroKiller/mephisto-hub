import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MENU_SCREENS } from '../../config/screens.config';
import { CurrentScreenService } from './current-screen.service';

@Component({ template: '' })
class Page {}

function open(path: string) {
  history.replaceState(null, '', path);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', component: Page, data: { screen: 'home' } },
        {
          path: 'registry',
          data: { screen: 'registry' },
          children: [{ path: '', component: Page }],
        },
        { path: 'contact', component: Page, data: { screen: 'contact' } },
      ]),
    ],
  });
  return {
    screen: TestBed.inject(CurrentScreenService),
    router: TestBed.inject(Router),
  };
}

describe('CurrentScreenService', () => {
  afterEach(() => history.replaceState(null, '', '/'));

  it.each([
    ['/', 'home'],
    ['/registry?project=teamflow', 'registry'],
    ['/nothing-here', 'home'],
  ])('knows the screen of %s before the router does', (path, expected) => {
    expect(open(path).screen.current()).toBe(expected);
  });

  it('follows the navigation and remembers the last option of the menu', async () => {
    const { screen, router } = open('/');
    expect(screen.lastMenuIndex()).toBe(0);

    await router.navigateByUrl('/registry');
    expect(screen.current()).toBe('registry');
    expect(screen.isHome()).toBe(false);

    await router.navigateByUrl('/');
    expect(screen.isHome()).toBe(true);
    expect(screen.lastMenuIndex()).toBe(MENU_SCREENS.indexOf('registry'));
  });
});
