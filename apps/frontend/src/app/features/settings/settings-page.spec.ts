import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/language.service';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  function open() {
    TestBed.configureTestingModule({
      imports: [SettingsPage, ...translocoTesting()],
      providers: [provideRouter([]), ...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...element.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === text,
      ) as HTMLButtonElement;

    return { fixture, element, button };
  }

  beforeEach(() => localStorage.clear());

  it('opens the csTimer import, and goes back to the settings', () => {
    const { fixture, element } = open();

    (element.querySelector('.settings-page__link-row') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.cstimer-import__title')?.textContent?.trim()).toBe(
      'Import from csTimer',
    );

    (element.querySelector('.cstimer-import__back') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.settings-page__title')?.textContent?.trim()).toBe('Settings');
  });

  it('switches the language and the text follows', async () => {
    const { fixture, element, button } = open();

    button('Français').click();
    TestBed.tick();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(LanguageService).language()).toBe('fr');
    expect(TestBed.inject(TranslocoService).getActiveLang()).toBe('fr');
    expect(element.querySelector('h1')?.textContent).toBe('Réglages');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('switches to the dark theme', () => {
    const { button } = open();

    button('Dark').click();
    TestBed.tick();

    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('shows the version last', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ version: 'v0.1.2' })),
    );
    const { fixture, element } = open();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    vi.unstubAllGlobals();
    const row = element.querySelector('.settings-page__body')?.lastElementChild;

    expect(row?.classList).toContain('settings-page__version');
    expect(row?.querySelector('.settings-page__label')?.textContent?.trim()).toBe('Version');
    expect(row?.querySelector('.settings-page__version-value')?.textContent?.trim()).toBe('v0.1.2');
  });

  it('shows dev without a deployed version', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    );
    const { fixture, element } = open();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    vi.unstubAllGlobals();

    expect(element.querySelector('.settings-page__version-value')?.textContent?.trim()).toBe('dev');
  });

  it('leads back to the timer', () => {
    const { element } = open();

    expect(element.querySelector('.settings-page__back')?.getAttribute('href')).toBe('/');
  });
});
