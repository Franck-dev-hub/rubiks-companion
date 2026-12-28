// The browser writes a dash between the two dates: a word reads better.
export function formatDates(start: number, end: number, language: string, until: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' })
    .formatRangeToParts(start, end)
    .map(({ value }) => (/^\s*[-\u2010-\u2015]\s*$/.test(value) ? ` ${until} ` : value))
    .join('');
}
