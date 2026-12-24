import { firstParagraph } from './first-paragraph.util';

describe('firstParagraph', () => {
  it.each([
    ['One line', 'One line'],
    ['First\n\nDone when:\n- It works', 'First'],
    ['First\r\n\r\nSecond', 'First'],
    ['First\n   \nSecond', 'First'],
    ['\n\n  First\n\nSecond', 'First'],
    ['Same\nparagraph\n\nSecond', 'Same\nparagraph'],
    ['  ', ''],
  ])('of %j is %j', (text, expected) => {
    expect(firstParagraph(text)).toBe(expected);
  });
});
