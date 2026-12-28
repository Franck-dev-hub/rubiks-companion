import { gaussian, smoothPath, through } from './smooth-line';

describe('gaussian', () => {
  it('keeps a flat line flat', () => {
    const flat = Array.from({ length: 50 }, (_, x) => ({ x, y: 7 }));
    expect(gaussian(flat, 10, 8).every(({ y }) => Math.abs(y - 7) < 1e-9)).toBe(true);
  });

  it('softens a jump, from the first point to the last', () => {
    const jump = Array.from({ length: 101 }, (_, x) => ({ x, y: x < 50 ? 0 : 100 }));
    const line = gaussian(jump, 10, 5);
    const steps = line.slice(1).map(({ y }, index) => y - line[index].y);

    expect([line[0].x, line.at(-1)!.x]).toEqual([0, 100]);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...steps)).toBeLessThan(25);
  });

  it('counts each point, not each pixel', () => {
    const points = [{ x: 0, y: 0 }, ...Array.from({ length: 9 }, () => ({ x: 1, y: 10 }))];
    expect(gaussian(points, 100, 5).at(-1)!.y).toBeCloseTo(9, 1);
  });

  it('crosses a long gap', () => {
    const line = gaussian(
      [
        { x: 0, y: 1 },
        { x: 5000, y: 2 },
      ],
      10,
      8,
    );
    expect(line.map(({ y }) => y)).toEqual([1, 2]);
  });
});

describe('through', () => {
  const flat = Array.from({ length: 21 }, (_, index) => ({ x: index * 10, y: 50 }));

  it('goes through every anchor, and only bends the line near it', () => {
    const line = through(flat, [{ x: 100, y: 20 }], 15, 5);
    const at = (x: number) => line.find((place) => place.x === x)!.y;

    expect(at(100)).toBe(20);
    expect(at(110)).toBeLessThan(40);
    expect(at(0)).toBeCloseTo(50);
    expect(at(200)).toBeCloseTo(50);
  });

  it('leaves a line without anchors as it is', () => {
    expect(through(flat, [], 15, 5)).toEqual(flat);
    expect(through([], [{ x: 1, y: 1 }], 15, 5)).toEqual([]);
  });
});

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
