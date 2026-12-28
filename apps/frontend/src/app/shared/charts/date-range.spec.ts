import { formatDates } from './date-range';

describe('formatDates', () => {
  const [start, end] = [new Date(2024, 1, 5).getTime(), new Date(2024, 1, 25).getTime()];

  it.each([
    ['fr', 'au', '5 au 25 févr. 2024'],
    ['en-GB', 'to', '5 to 25 Feb 2024'],
    ['es', 'al', '5 al 25 feb 2024'],
    ['it', 'al', '05 al 25 feb 2024'],
  ])('puts a word between two dates, not a dash, in %s', (language, until, expected) => {
    expect(formatDates(start, end, language, until)).toBe(expected);
  });

  it('writes a single day once', () => {
    expect(formatDates(start, start, 'en-GB', 'to')).toBe('5 Feb 2024');
  });
});
