import { Range, isWithin } from '../../../shared/charts/stats-period.service';
import { midnight } from '../../../shared/solves/practice-days';
import { Result } from '../../../shared/solves/solve-time';
import { Series, Solved } from '../series';

export interface CurveRow {
  day: number;
  count: number;
  best: Result;
  // Of each series given, as the last solve of the day left them.
  averages: (Result | null)[];
}

// One row per day of the period with a solve, oldest first: the curve has a value per solve.
export function curveRows(
  solved: readonly Solved[],
  series: readonly Series[],
  within: Range,
): CurveRow[] {
  const rows: CurveRow[] = [];
  solved.forEach(({ at, time }, index) => {
    if (!isWithin(within, at)) {
      return;
    }
    const day = midnight(at);
    let row = rows.at(-1);
    if (row?.day !== day) {
      row = { day, count: 0, best: 'DNF', averages: [] };
      rows.push(row);
    }
    row.count += 1;
    if (time !== 'DNF' && (row.best === 'DNF' || time < row.best)) {
      row.best = time;
    }
    row.averages = series.map(({ values }) => values[index]);
  });

  return rows;
}
