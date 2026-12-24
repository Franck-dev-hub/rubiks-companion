export type Platform = 'linux' | 'windows' | 'apple' | 'android';

export function platformOf(userAgent: string): Platform | null {
  if (/Android/.test(userAgent)) {
    return 'android';
  }
  if (/iPhone|iPad/.test(userAgent)) {
    return null;
  }
  if (/Windows/.test(userAgent)) {
    return 'windows';
  }
  if (/Macintosh/.test(userAgent)) {
    return 'apple';
  }

  return /Linux/.test(userAgent) ? 'linux' : null;
}
