const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// Each unit until its count grows long: 13 days, then 2 weeks.
const UNITS = [
  { unit: 'minute', size: MINUTE, below: HOUR },
  { unit: 'hour', size: HOUR, below: DAY },
  { unit: 'day', size: DAY, below: 14 * DAY },
  { unit: 'week', size: 7 * DAY, below: 182 * DAY },
  { unit: 'month', size: 30.4 * DAY, below: 730 * DAY },
  { unit: 'year', size: 365.25 * DAY, below: Infinity },
] as const;

// "17 weeks ago", in the user's language.
export function timeSince(at: number, now: number, language: string): string {
  const age = Math.max(0, now - at);
  const { unit, size } = UNITS.find(({ below }) => age < below)!;

  return new Intl.RelativeTimeFormat(language, { numeric: 'always' }).format(
    -Math.floor(age / size),
    unit,
  );
}
