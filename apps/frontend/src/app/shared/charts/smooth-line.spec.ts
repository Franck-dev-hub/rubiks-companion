import { smoothPath } from './smooth-line';

describe('smoothPath', () => {
  it('draws nothing, a point, then curves', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([{ x: 1, y: 2 }])).toBe('M1 2');
    expect(
      smoothPath([
        { x: 0, y: 0 },
        { x: 30, y: 30 },
      ]),
    ).toBe('M0 0C10 10 20 20 30 30');
  });

  it('flattens at a peak instead of going past it', () => {
    const path = smoothPath([
      { x: 0, y: 30 },
      { x: 30, y: 0 },
      { x: 60, y: 30 },
    ]);
    expect(path).toContain('20 0 30 0C40 0');
  });
});
