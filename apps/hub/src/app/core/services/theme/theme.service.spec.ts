import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

const KEY = 'mephisto-hub-theme';
const open = () => TestBed.inject(ThemeService);
const scheme = () => document.documentElement.style.colorScheme;

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [null, 'dark'],
    ['dark', 'dark'],
    ['light', 'light'],
    ['anything else', 'dark'],
  ])('with %s saved it starts %s', (saved, expected) => {
    if (saved) localStorage.setItem(KEY, saved);
    expect(open().isDark()).toBe(expected === 'dark');
    expect(scheme()).toBe(expected);
  });

  it('switches and remembers it', () => {
    const theme = open();
    theme.toggle(new MouseEvent('click'));
    expect(theme.isDark()).toBe(false);
    expect(scheme()).toBe('light');
    expect(localStorage.getItem(KEY)).toBe('light');
  });

  it('still switches when the storage is blocked', () => {
    const theme = open();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    theme.toggle(new MouseEvent('click'));
    expect(scheme()).toBe('light');
  });
});
