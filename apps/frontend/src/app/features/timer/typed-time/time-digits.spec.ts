import { digitsOf, showDigits, timeOf } from './time-digits';

describe('time digits', () => {
  it.each([
    ['1', '0.01', 1],
    ['1234', '12.34', 1_234],
    ['7500', '75.00', 7_500],
    ['10234', '1:02.34', 6_234],
    ['123456', '12:34.56', 75_456],
  ])('reads %s from the right', (digits, shown, time) => {
    expect(showDigits(digits)).toBe(shown);
    expect(timeOf(digits)).toBe(time);
  });

  it('refuses 75 seconds after a minute', () => {
    expect(timeOf('17500')).toBeNull();
  });

  it('keeps the digits of what is typed or pasted', () => {
    expect(digitsOf('1:02.34')).toBe('10234');
    expect(digitsOf('0.012')).toBe('12');
    expect(digitsOf('abc')).toBe('');
    expect(digitsOf('12345678')).toBe('123456');
  });
});
