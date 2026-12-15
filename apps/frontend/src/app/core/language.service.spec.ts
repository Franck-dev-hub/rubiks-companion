import { fromBrowser } from './language.service';

describe('fromBrowser', () => {
  it('takes the first browser language the app speaks', () => {
    expect(fromBrowser(['de-DE', 'es-MX', 'fr'])).toBe('es');
  });

  it('matches by primary subtag', () => {
    expect(fromBrowser(['fr-CA'])).toBe('fr');
    expect(fromBrowser(['en-US'])).toBe('en-GB');
  });

  it('falls back to British English', () => {
    expect(fromBrowser(['de', 'ja'])).toBe('en-GB');
    expect(fromBrowser([])).toBe('en-GB');
  });
});
