import { Range, isWithin } from '../../../shared/charts/stats-period.service';
import { Series, SeriesKind, Solved } from '../series';

export const HEIGHT = 230;
const LEFT = 34;
const RIGHT = 6;
const TOP = 8;
const BOTTOM = 24;
// Of the time shown, and a month at least: a shorter gap is a slow rhythm, not a pause.
const PAUSE = 0.25;
const RECORD_GAP = 16;
// Pixels: closer values share a point of the line.
const GROUP = 8;
const HOUR = 60 * 60 * 1000;
const MONTH = 30 * 24 * HOUR;
const STEPS = [10, 20, 50, 100, 200, 500, 1000, 1500, 3000, 6000, 12_000, 30_000, 60_000];

export interface CurvePoint {
  // Its place among all the solves.
  index: number;
  at: number;
  x: number;
  time: number;
}

export interface CurveLine {
  kind: SeriesKind;
  // Empty for the single times, which are dots.
  path: string;
  records: { x: number; y: number; time: number }[];
}

export interface Curve {
  points: CurvePoint[];
  // Every solve as a dot of one line: thousands of elements would stall a phone.
  dots: string;
  lines: CurveLine[];
  ticks: { time: number; y: number }[];
  dates: { at: number; x: number; anchor: 'start' | 'middle' }[];
  start: number;
  end: number;
  bottom: number;
  left: number;
}

export function curveOf(
  solved: readonly Solved[],
  series: readonly Series[],
  within: Range,
  width: number,
  // Null for the last solve.
  endsAt: number | null,
): Curve | null {
  const shown = solved.flatMap(({ at, time }, index) =>
    isWithin(within, at) && time !== 'DNF' ? [{ index, at, time }] : [],
  );
  if (shown.length === 0) {
    return null;
  }
  const sorted = shown.map(({ time }) => time).sort((a, b) => a - b);
  const [low, high] = [sorted[0], sorted[sorted.length - 1]];
  // A solve left running stays on the top edge instead of flattening all the others.
  const top = Math.min(high, sorted[Math.floor((sorted.length - 1) * 0.98)] * 1.3);
  const step = STEPS.find((each) => (top - low) / each <= 5) ?? Math.ceil((top - low) / 5);
  // Room under the fastest solve, for the time written there.
  const from = Math.max(0, Math.floor((low - step / 2) / step) * step);
  const to = Math.max(from + step, Math.ceil(top / step) * step);
  const start = shown[0].at;
  const end = endsAt ?? shown[shown.length - 1].at;
  const range = Math.max(end - start, HOUR);
  const bottom = HEIGHT - BOTTOM;

  const x = (at: number): number => LEFT + 4 + ((at - start) / range) * (width - LEFT - RIGHT - 4);
  const y = (time: number): number =>
    TOP + ((to - Math.min(time, to)) / (to - from)) * (bottom - TOP);
  const points = shown.map((point) => ({ ...point, x: x(point.at) }));
  const places = new Set(
    points.map((each) => `M${each.x.toFixed(0)} ${y(each.time).toFixed(0)}h0`),
  );
  const lineOf = ({ kind, values, records }: Series): CurveLine => {
    const places = points.flatMap((each) => {
      const value = values[each.index];

      return typeof value === 'number' ? [{ at: each.at, x: each.x, y: y(value) }] : [];
    });

    return {
      kind,
      path: kind === 'pb' ? '' : pathOf(places, Math.max(range * PAUSE, MONTH)),
      records: apart(
        records
          .filter(({ at }) => at >= start && at <= end)
          .map(({ at, time }) => ({ x: x(at), y: y(time), time })),
      ),
    };
  };
  const middle = { at: start + range / 2, x: x(start + range / 2), anchor: 'middle' } as const;

  return {
    points,
    dots: [...places].join(''),
    lines: series.map(lineOf).filter(({ path, records }) => path !== '' || records.length > 0),
    ticks: Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => ({
      time: from + index * step,
      y: y(from + index * step),
    })),
    dates: [
      { at: start, x: LEFT, anchor: 'start' },
      // Under four days, the two dates would often be the same.
      ...(range > 96 * HOUR ? [middle] : []),
    ],
    start,
    end,
    bottom,
    left: LEFT,
  };
}

interface Place {
  at: number;
  x: number;
  y: number;
}

// Straight from each value to the next, records or not. Over a long pause the last one stays: nothing moved it.
function pathOf(places: readonly Place[], pause: number): string {
  return grouped(places)
    .map(({ at, x, y }, index, kept) => {
      const before = kept[index - 1];
      const point = `${x.toFixed(1)} ${y.toFixed(1)}`;
      if (before === undefined) {
        return `M${point}`;
      }

      return at - before.at > pause ? `H${x.toFixed(1)}L${point}` : `L${point}`;
    })
    .join('');
}

// The values of one session stand almost on one place, and would draw a bar: their mean stands for them.
function grouped(places: readonly Place[]): Place[] {
  const groups: Place[][] = [];
  for (const place of places) {
    const group = groups.at(-1);
    if (group !== undefined && place.x - group[0].x < GROUP) {
      group.push(place);
    } else {
      groups.push([place]);
    }
  }
  const mean = (group: readonly Place[], key: keyof Place): number =>
    group.reduce((sum, place) => sum + place[key], 0) / group.length;

  return groups.map((group) => ({
    at: mean(group, 'at'),
    x: mean(group, 'x'),
    y: mean(group, 'y'),
  }));
}

// While the user improves, an average beats its record at almost every solve: of close ones, the best stays.
function apart(records: CurveLine['records']): CurveLine['records'] {
  return records.reduceRight<CurveLine['records']>(
    (kept, record) =>
      kept.length > 0 && kept[0].x - record.x < RECORD_GAP ? kept : [record, ...kept],
    [],
  );
}

// 20, 1:30: a tick of the axis needs no hundredths, unless the scale is that fine.
export function tickLabel(time: number): string {
  const minutes = Math.floor(time / 6000);
  const seconds = (time % 6000) / 100;
  const text = Number.isInteger(seconds) ? `${seconds}` : seconds.toFixed(1);

  return minutes === 0 ? text : `${minutes}:${text.padStart(2, '0')}`;
}
