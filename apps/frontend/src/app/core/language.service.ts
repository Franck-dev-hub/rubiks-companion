import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

export const LANGUAGES = ['en-GB', 'fr', 'es', 'it'] as const;
export type Language = (typeof LANGUAGES)[number];

const STORAGE_KEY = 'rubiks-companion.language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly transloco = inject(TranslocoService);

  readonly language = signal<Language>(
    readLanguage(localStorage.getItem(STORAGE_KEY)) ?? fromBrowser(navigator.languages),
  );

  constructor() {
    effect(() => {
      const language = this.language();
      this.transloco.setActiveLang(language);
      this.document.documentElement.lang = language;
      localStorage.setItem(STORAGE_KEY, language);
    });
  }
}

function readLanguage(stored: string | null): Language | null {
  return LANGUAGES.find((language) => language === stored) ?? null;
}

// The first browser language the app speaks, by its primary subtag, else British English.
export function fromBrowser(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const primary = tag.toLowerCase().split('-')[0];
    const match = LANGUAGES.find((language) => language.toLowerCase().split('-')[0] === primary);
    if (match !== undefined) {
      return match;
    }
  }

  return 'en-GB';
}
