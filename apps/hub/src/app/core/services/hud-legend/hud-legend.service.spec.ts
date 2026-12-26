import {
  createEnvironmentInjector,
  EnvironmentInjector,
  runInInjectionContext,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HudLegendService } from './hud-legend.service';

const SELECT = { keys: '↑↓', label: 'SELECT' };
const OPEN = { keys: '⏎', label: 'OPEN' };

/** A screen that shows its keys, until it is destroyed. */
function screen(legend: HudLegendService, hint: typeof SELECT) {
  const injector = createEnvironmentInjector(
    [],
    TestBed.inject(EnvironmentInjector),
  );
  runInInjectionContext(injector, () => legend.show(() => [hint]));
  return injector;
}

describe('HudLegendService', () => {
  it('shows the keys of a screen until it goes away', () => {
    const legend = TestBed.inject(HudLegendService);
    expect(legend.hints()).toEqual([]);
    const about = screen(legend, SELECT);
    expect(legend.hints()).toEqual([SELECT]);
    about.destroy();
    expect(legend.hints()).toEqual([]);
  });

  it('keeps those of the next screen when the previous one goes away later', () => {
    const legend = TestBed.inject(HudLegendService);
    const about = screen(legend, SELECT);
    screen(legend, OPEN);
    about.destroy();
    expect(legend.hints()).toEqual([OPEN]);
  });
});
