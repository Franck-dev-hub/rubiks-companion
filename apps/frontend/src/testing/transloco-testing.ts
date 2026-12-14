import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';
import en from '../i18n/en-GB.json';
import fr from '../i18n/fr.json';

// Real translation files, loaded at once, so tests read the text a user sees.
export function translocoTesting() {
  return [
    TranslocoTestingModule.forRoot({
      langs: { 'en-GB': en, fr },
      translocoConfig: {
        availableLangs: ['en-GB', 'fr'],
        defaultLang: 'en-GB',
        reRenderOnLangChange: true,
      },
      preloadLangs: true,
    }),
  ];
}

export const translocoTestingProviders = [provideTranslocoMessageformat()];

// jsdom has no modal dialog: enough of one for a sheet to open and close.
export function stubDialog(): void {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
