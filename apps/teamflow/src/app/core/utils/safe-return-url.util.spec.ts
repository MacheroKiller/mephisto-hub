import { safeReturnUrl } from './safe-return-url.util';

describe('safeReturnUrl', () => {
  it.each(['/', '/stories/42', '/backlog?page=2#top'])('keeps %j', (url) => {
    expect(safeReturnUrl(url)).toBe(url);
  });

  it.each([
    null,
    '',
    'stories/42',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    'javascript:alert(1)',
    '/login',
    '/login?returnUrl=/login',
    '/%zz',
  ])('sends %j to the home page', (url) => {
    expect(safeReturnUrl(url)).toBe('/');
  });
});
