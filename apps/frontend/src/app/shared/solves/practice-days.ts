export interface PracticeDay {
  // Midnight of that day, local time.
  start: number;
  solves: number;
  drills: number;
}

export function midnight(time: number, daysBefore = 0): number {
  const date = new Date(time);

  // By date, not by 24 hours: a day is shorter or longer when the clocks change.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysBefore).getTime();
}

// The days up to today, oldest first, in the device's time zone.
export function practiceDays(
  solvedAt: readonly number[],
  drilledAt: readonly number[],
  now: number,
  count: number,
): PracticeDay[] {
  const days = new Map<number, PracticeDay>();
  for (let before = count - 1; before >= 0; before--) {
    const start = midnight(now, before);
    days.set(start, { start, solves: 0, drills: 0 });
  }
  for (const [times, kind] of [
    [solvedAt, 'solves'],
    [drilledAt, 'drills'],
  ] as const) {
    for (const time of times) {
      const day = days.get(midnight(time));
      if (day !== undefined) {
        day[kind] += 1;
      }
    }
  }

  return [...days.values()];
}

// 0 without practice, then 1 to 3: a day is measured against the user's other days, not a fixed count.
export function levelsOf(days: readonly PracticeDay[]): number[] {
  const totals = days.map(({ solves, drills }) => solves + drills);
  const active = totals.filter((total) => total > 0).sort((a, b) => a - b);
  const bounds = [1 / 3, 2 / 3].map((part) => active[Math.floor(active.length * part)]);

  return totals.map((total) =>
    total === 0 ? 0 : 1 + bounds.filter((bound) => total >= bound).length,
  );
}
