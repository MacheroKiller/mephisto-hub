import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

const colorScheme = () => document.documentElement.style.colorScheme;

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());

  it('starts dark and remembers the change', () => {
    const theme = TestBed.inject(ThemeService);
    expect(colorScheme()).toBe('dark');

    theme.toggle(new MouseEvent('click'));
    expect(theme.isDark()).toBe(false);
    expect(colorScheme()).toBe('light');

    TestBed.resetTestingModule();
    expect(TestBed.inject(ThemeService).isDark()).toBe(false);
  });
});
