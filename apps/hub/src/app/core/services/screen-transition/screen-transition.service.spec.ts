import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { screenLeaveGuard } from '../../guards/screen-leave.guard';
import { ScreenTransitionService } from './screen-transition.service';

@Component({ template: '' })
class Page {}

async function open() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        {
          path: '',
          canActivateChild: [screenLeaveGuard],
          children: [
            { path: '', pathMatch: 'full', component: Page },
            // Two routes at once, as Registry: the guard runs for both.
            { path: 'registry', children: [{ path: '', component: Page }] },
          ],
        },
      ]),
    ],
  });
  const transition = TestBed.inject(ScreenTransitionService);
  const router = TestBed.inject(Router);
  await router.navigateByUrl('/');
  return { transition, router };
}

const later = (ms: number) => new Promise((done) => setTimeout(done, ms));

describe('ScreenTransitionService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('waits once for the screen to leave, and not on the first load', async () => {
    const { transition, router } = await open();
    expect(transition.leaving()).toBe(false);

    const start = performance.now();
    const navigation = router.navigateByUrl('/registry');
    await later(50);
    expect(transition.leaving()).toBe(true);
    expect(router.url).toBe('/');

    await navigation;
    expect(router.url).toBe('/registry');
    expect(transition.leaving()).toBe(false);
    expect(performance.now() - start).toBeLessThan(390);
  });

  it('brings the screen back when the user returns to it halfway', async () => {
    const { transition, router } = await open();
    const resumed = vi.fn();
    transition.resumed.subscribe(resumed);

    const navigation = router.navigateByUrl('/registry');
    await later(50);
    await router.navigateByUrl('/');
    await navigation;
    expect(router.url).toBe('/');
    expect(resumed).toHaveBeenCalledOnce();
    expect(transition.leaving()).toBe(false);
  });

  it('does not wait with reduced motion', async () => {
    const { transition } = await open();
    vi.spyOn(globalThis, 'matchMedia').mockReturnValue({
      matches: true,
    } as MediaQueryList);
    expect(transition.leave()).toBe(true);
    expect(transition.leaving()).toBe(false);
  });
});
