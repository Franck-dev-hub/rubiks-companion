import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/language.service';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { TimerSettingsService } from '../timer/timer-settings.service';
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

  it('turns inspection on', () => {
    const { element } = open();

    (element.querySelector('[role="switch"]') as HTMLButtonElement).click();

    expect(TestBed.inject(TimerSettingsService).inspection()).toBe(true);
  });

  it('offers the countdown only once inspection is on, and turns it off', () => {
    const { fixture, element } = open();
    const switches = () => element.querySelectorAll<HTMLButtonElement>('[role="switch"]');
    expect(switches()).toHaveLength(2);

    switches()[0].click();
    fixture.detectChanges();
    switches()[1].click();
    TestBed.tick();

    expect(TestBed.inject(TimerSettingsService).countdown()).toBe(false);
    expect(localStorage.getItem('rubiks-companion.inspection-countdown')).toBe('off');
  });

  it('sets how a connected cube is shown, and whether it stops the timer', () => {
    const { button, element } = open();
    const settings = TestBed.inject(TimerSettingsService);

    button('3D').click();
    element.querySelector<HTMLButtonElement>('[aria-labelledby="stop-on-solved-label"]')?.click();
    TestBed.tick();

    expect(settings.cubeView()).toBe('3d');
    expect(settings.stopOnSolved()).toBe(false);
    expect(localStorage.getItem('rubiks-companion.cube-view')).toBe('3d');
  });

  it('switches to typed scrambles', () => {
    const { button } = open();

    button('Manual').click();
    TestBed.tick();

    expect(TestBed.inject(TimerSettingsService).scrambles()).toBe('typed');
    expect(localStorage.getItem('rubiks-companion.scrambles')).toBe('typed');
  });

  it('leads back to the timer', () => {
    const { element } = open();

    expect(element.querySelector('.settings-page__back')?.getAttribute('href')).toBe('/');
  });
});
