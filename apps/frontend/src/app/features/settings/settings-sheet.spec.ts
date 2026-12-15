import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/language.service';
import {
  translocoTesting,
  translocoTestingProviders,
  stubDialog,
} from '../../../testing/transloco-testing';
import { TimerSettingsService } from '../timer/timer-settings.service';
import { SettingsSheet } from './settings-sheet';

describe('SettingsSheet', () => {
  function open() {
    TestBed.configureTestingModule({
      imports: [SettingsSheet, ...translocoTesting()],
      providers: [...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(SettingsSheet);
    fixture.componentInstance.open();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...element.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === text,
      ) as HTMLButtonElement;

    return { fixture, element, button };
  }

  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  it('opens the csTimer import, and goes back to the settings', () => {
    const { fixture, element } = open();

    (element.querySelector('.settings-sheet__link-row') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.cstimer-import__title')?.textContent?.trim()).toBe(
      'Import from csTimer',
    );

    (element.querySelector('.cstimer-import__back') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.settings-sheet__title')?.textContent?.trim()).toBe('Settings');
  });

  it('switches the language and the text follows', async () => {
    const { fixture, element, button } = open();

    button('Français').click();
    TestBed.tick();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(LanguageService).language()).toBe('fr');
    expect(TestBed.inject(TranslocoService).getActiveLang()).toBe('fr');
    expect(element.querySelector('h2')?.textContent).toBe('Réglages');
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
    expect(switches()).toHaveLength(1);

    switches()[0].click();
    fixture.detectChanges();
    switches()[1].click();
    TestBed.tick();

    expect(TestBed.inject(TimerSettingsService).countdown()).toBe(false);
    expect(localStorage.getItem('rubiks-companion.inspection-countdown')).toBe('off');
  });

  it('switches to typed scrambles', () => {
    const { button } = open();

    button('Manual').click();
    TestBed.tick();

    expect(TestBed.inject(TimerSettingsService).scrambles()).toBe('typed');
    expect(localStorage.getItem('rubiks-companion.scrambles')).toBe('typed');
  });

  it('closes', () => {
    const { fixture, button } = open();

    button('Close').click();

    expect(fixture.componentInstance.isOpen()).toBe(false);
  });
});
