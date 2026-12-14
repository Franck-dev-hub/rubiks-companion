import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/language.service';
import {
  translocoTesting,
  translocoTestingProviders,
  stubDialog,
} from '../../../testing/transloco-testing';
import { InspectionSettingService } from '../timer/inspection-setting.service';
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

    expect(TestBed.inject(InspectionSettingService).enabled()).toBe(true);
  });

  it('closes', () => {
    const { fixture, button } = open();

    button('Close').click();

    expect(fixture.componentInstance.isOpen()).toBe(false);
  });
});
