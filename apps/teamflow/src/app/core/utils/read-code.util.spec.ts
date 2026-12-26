import { readCode } from './read-code.util';

describe('readCode', () => {
  it.each([
    ['042917', '042917'],
    [' 042 917 ', '042917'],
    ['042-917', '042917'],
    ['04291', null],
    ['0429170', null],
    ['04291a', null],
    ['', null],
  ])('reads %o as %o', (written, code) => {
    expect(readCode(written)).toBe(code);
  });
});
