// Minutes, seconds and hundredths, two digits each.
const MOST_DIGITS = 6;

// The digits of the field, whatever else was typed or pasted between them.
export function digitsOf(text: string): string {
  return text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MOST_DIGITS);
}

// Read from the right, as on a competition sheet: 1234 is 12.34 and 10234 is 1:02.34.
export function showDigits(digits: string): string {
  if (digits === '') {
    return '';
  }
  const padded = digits.padStart(3, '0');
  const minutes = padded.slice(0, -4);

  return `${minutes === '' ? '' : `${minutes}:`}${padded.slice(-4, -2)}.${padded.slice(-2)}`;
}

// In hundredths. Null when no clock shows it: 1:75.00.
export function timeOf(digits: string): number | null {
  const minutes = Number(digits.slice(0, -4));
  const seconds = Number(digits.slice(-4, -2));

  return minutes > 0 && seconds > 59
    ? null
    : (minutes * 60 + seconds) * 100 + Number(digits.slice(-2));
}
