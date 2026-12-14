import { parseColour, standardColours } from './colour';

describe('parseColour', () => {
  it('keeps a six-digit hex colour, in lower case', () => {
    expect(parseColour(' #1A2B3C ')).toBe('#1a2b3c');
  });

  it('turns rgb() into hex', () => {
    expect(parseColour('rgb(255, 0, 16)')).toBe('#ff0010');
    expect(parseColour('RGB(1,2,3)')).toBe('#010203');
  });

  it('refuses anything else', () => {
    for (const text of ['#fff', '1a2b3c', 'rgb(256, 0, 0)', 'red', 'url(x)', 'rgb(1, 2)', '']) {
      expect(parseColour(text)).toBeNull();
    }
  });
});

describe('standardColours', () => {
  it('follows the WCA scheme, white on top and green in front', () => {
    expect(standardColours()).toMatchObject({ U: '#ffffff', F: '#16a05a', D: '#f2c230' });
  });
});
