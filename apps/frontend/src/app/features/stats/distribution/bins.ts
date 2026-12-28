export interface Bin {
  // Hundredths of a second: from included, to excluded.
  from: number;
  to: number;
  count: number;
  // Holds a part of the middle half of the times.
  middle: boolean;
  // The last one also takes the rare times far above the others.
  open: boolean;
}

export interface Distribution {
  bins: Bin[];
  // Half of the times fall between them.
  low: number;
  high: number;
}

const WIDTHS = [25, 50, 100, 200, 500, 1000, 1500, 3000, 6000, 12_000, 30_000];
const MAX_BINS = 24;

export function distributionOf(times: readonly number[]): Distribution | null {
  if (times.length === 0) {
    return null;
  }
  const sorted = [...times].sort((a, b) => a - b);
  const at = (part: number): number => sorted[Math.floor(part * (sorted.length - 1))];
  const [low, high] = [at(0.25), at(0.75)];
  // One solve left running for minutes would squeeze all the others into a bar.
  const top = Math.min(sorted[sorted.length - 1], Math.max(at(0.99), high + 3 * (high - low)));
  const width =
    WIDTHS.find((each) => Math.floor(top / each) - Math.floor(sorted[0] / each) < MAX_BINS) ??
    Math.ceil((top - sorted[0]) / (MAX_BINS - 1));
  const first = Math.floor(sorted[0] / width);
  const bins = Array.from({ length: Math.floor(top / width) - first + 1 }, (_, index): Bin => {
    const from = (first + index) * width;

    return {
      from,
      to: from + width,
      count: 0,
      middle: from <= high && from + width > low,
      open: false,
    };
  });
  for (const time of sorted) {
    const index = Math.floor(time / width) - first;
    bins[Math.min(index, bins.length - 1)].count += 1;
    bins[bins.length - 1].open ||= index >= bins.length;
  }

  return { bins, low, high };
}
