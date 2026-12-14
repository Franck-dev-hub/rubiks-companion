import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type ThemeChoice = 'system' | 'light' | 'dark';

// Same key as the script in index.html.
const STORAGE_KEY = 'rubiks-companion.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly systemDark = this.document.defaultView?.matchMedia(
    '(prefers-color-scheme: dark)',
  );

  readonly choice = signal<ThemeChoice>(readChoice(localStorage.getItem(STORAGE_KEY)));
  private readonly systemIsDark = signal(this.systemDark?.matches ?? false);

  constructor() {
    this.systemDark?.addEventListener('change', (event) => this.systemIsDark.set(event.matches));

    effect(() => {
      const choice = this.choice();
      const dark = choice === 'dark' || (choice === 'system' && this.systemIsDark());
      this.document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';

      if (choice === 'system') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, choice);
      }
    });
  }
}

function readChoice(stored: string | null): ThemeChoice {
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}
