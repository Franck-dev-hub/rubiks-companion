import { platformOf } from './platform';

describe('platformOf', () => {
  it('names the system, and tells Android from Linux', () => {
    expect(platformOf('Mozilla/5.0 (X11; Linux x86_64) Chrome/143.0')).toBe('linux');
    expect(platformOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0')).toBe('windows');
    expect(platformOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1')).toBe(
      'apple',
    );
    expect(platformOf('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/143.0')).toBe('android');
    expect(platformOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBeNull();
  });
});
