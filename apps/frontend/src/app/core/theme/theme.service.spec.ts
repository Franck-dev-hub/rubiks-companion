import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());

  it('applies and keeps a chosen theme', () => {
    const theme = TestBed.inject(ThemeService);

    theme.choice.set('dark');
    TestBed.tick();

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('rubiks-companion.theme')).toBe('dark');
  });

  it('forgets the choice when back to the system theme', () => {
    localStorage.setItem('rubiks-companion.theme', 'light');
    const theme = TestBed.inject(ThemeService);

    theme.choice.set('system');
    TestBed.tick();

    expect(localStorage.getItem('rubiks-companion.theme')).toBeNull();
  });
});
