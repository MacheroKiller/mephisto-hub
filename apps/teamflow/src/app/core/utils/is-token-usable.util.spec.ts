import { isTokenUsable } from './is-token-usable.util';
import { testToken } from './testing-token.util';

describe('isTokenUsable', () => {
  it('accepts a token that has not expired', () => {
    expect(isTokenUsable(testToken(60))).toBe(true);
  });

  it('rejects an expired token', () => {
    expect(isTokenUsable(testToken(-1))).toBe(false);
  });

  it.each([
    '',
    'hello',
    'a.b.c',
    `a.${btoa('null')}.c`,
    `a.${btoa('{}')}.c`,
    `a.${btoa('{"exp":"9999999999"}')}.c`,
  ])('rejects %j', (token) => {
    expect(isTokenUsable(token)).toBe(false);
  });
});
