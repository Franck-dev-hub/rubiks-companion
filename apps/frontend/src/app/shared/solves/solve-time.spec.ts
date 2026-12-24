import { formatCentiseconds, formatResult, resultOf } from './solve-time';

describe('resultOf', () => {
  it('truncates to the hundredth', () => {
    expect(resultOf(12_349, 'none')).toBe(1234);
  });

  it('adds two seconds for a +2', () => {
    expect(resultOf(12_349, '+2')).toBe(1434);
  });

  it('gives DNF whatever the time', () => {
    expect(resultOf(9_000, 'DNF')).toBe('DNF');
  });
});

describe('formatCentiseconds', () => {
  it.each([
    [0, '0.00'],
    [705, '7.05'],
    [5999, '59.99'],
    [6000, '1:00.00'],
    [7234, '1:12.34'],
  ])('formats %i as %s', (centiseconds, expected) => {
    expect(formatCentiseconds(centiseconds)).toBe(expected);
  });
});

describe('formatResult', () => {
  it('shows a dash when there is no result', () => {
    expect(formatResult(null)).toBe('-');
  });

  it('shows DNF', () => {
    expect(formatResult('DNF')).toBe('DNF');
  });
});
