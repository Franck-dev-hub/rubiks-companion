import { distributionOf } from './bins';

describe('distributionOf', () => {
  it('counts every time once, and marks the middle half', () => {
    const times = Array.from({ length: 101 }, (_, index) => 1000 + index * 10);
    const { bins, low, high } = distributionOf(times)!;

    expect(bins.reduce((sum, { count }) => sum + count, 0)).toBe(101);
    expect([low, high]).toEqual([1250, 1750]);
    expect(bins[0].from).toBe(1000);
    expect(bins.length).toBeLessThanOrEqual(24);
    expect(bins.filter(({ middle }) => middle)[0].from).toBeLessThanOrEqual(1250);
    expect(bins.some(({ open }) => open)).toBe(false);
  });

  it('keeps a readable width when one solve ran for ten minutes', () => {
    const times = [...Array.from({ length: 99 }, (_, index) => 2000 + index * 5), 60_000];
    const { bins } = distributionOf(times)!;

    expect(bins[0].to - bins[0].from).toBeLessThanOrEqual(100);
    expect(bins.at(-1)).toMatchObject({ open: true });
    expect(bins.reduce((sum, { count }) => sum + count, 0)).toBe(100);
  });

  it('draws a single time, and nothing without any', () => {
    expect(distributionOf([1234])!.bins).toHaveLength(1);
    expect(distributionOf([])).toBeNull();
  });
});
