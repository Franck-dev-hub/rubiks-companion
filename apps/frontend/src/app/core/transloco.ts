import { inject, isDevMode, provideAppInitializer } from '@angular/core';
import {
  Translation,
  TranslocoLoader,
  TranslocoService,
  provideTransloco,
} from '@jsverse/transloco';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';
import { firstValueFrom } from 'rxjs';
import { LANGUAGES, Language, LanguageService } from './language.service';
import { ThemeService } from './theme.service';

const FILES: Record<Language, () => Promise<{ default: Translation }>> = {
  'en-GB': () => import('../../i18n/en-GB.json'),
  fr: () => import('../../i18n/fr.json'),
  es: () => import('../../i18n/es.json'),
  it: () => import('../../i18n/it.json'),
};

// Bundled as lazy chunks rather than fetched over HTTP, so they load like the rest of the app.
class ChunkLoader implements TranslocoLoader {
  async getTranslation(language: string): Promise<Translation> {
    return (await FILES[language as Language]()).default;
  }
}

export function provideI18n() {
  return [
    provideTransloco({
      config: {
        availableLangs: [...LANGUAGES],
        defaultLang: 'en-GB',
        fallbackLang: 'en-GB',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { useFallbackTranslation: true },
      },
      loader: ChunkLoader,
    }),
    provideTranslocoMessageformat(),
    // The first screen waits for its language, so it never shows translation keys.
    provideAppInitializer(() => {
      inject(ThemeService);
      const language = inject(LanguageService).language();

      return firstValueFrom(inject(TranslocoService).load(language));
    }),
  ];
}
