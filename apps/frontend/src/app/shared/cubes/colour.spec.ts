import { faceLabel, facesOf, parseColour, standardColours } from './colour';
import { PUZZLES } from './events';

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
    expect(standardColours('333')).toMatchObject({ U: '#ffffff', F: '#16a05a', D: '#f2c230' });
  });

  it('gives each puzzle its own faces', () => {
    const counts = Object.fromEntries(PUZZLES.map((p) => [p, facesOf(p).length]));

    expect(counts).toEqual({
      '222': 6,
      '333': 6,
      '444': 6,
      '555': 6,
      '666': 6,
      '777': 6,
      pyram: 4,
      minx: 12,
      skewb: 6,
      sq1: 6,
      clock: 2,
    });
    expect(Object.keys(standardColours('minx'))).toEqual(facesOf('minx'));
    expect(new Set(Object.values(standardColours('minx'))).size).toBe(12);
    expect(standardColours('pyram')).toEqual({
      F: '#16a05a',
      L: '#d0343b',
      R: '#2361d1',
      D: '#f2c230',
    });
  });

  it('names faces by cube notation, side or number', () => {
    expect(faceLabel('333', 'U')).toEqual({ key: 'faces.U', params: {} });
    expect(faceLabel('minx', 'BF')).toEqual({ key: 'faces.numbered', params: { number: 11 } });
    expect(faceLabel('clock', 'B').key).toBe('faces.clockBack');
  });
});
