import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import en from '../../public/i18n/en-GB.json';
import uiEn from '../../public/i18n/ui/en-GB.json';
import { translocoTesting, translocoTestingProviders } from '../testing/transloco-testing';
import { App } from './app';
import { AccountService } from './core/account/account.service';

describe('App', () => {
  function open(wide: boolean, admitted = true) {
    TestBed.configureTestingModule({
      imports: [App, ...translocoTesting({ 'en-GB': en, 'ui/en-GB': uiEn })],
      providers: [
        provideRouter([]),
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: wide }) } },
        {
          provide: AccountService,
          useValue: { account: () => null, admitted: () => admitted },
        },
        ...translocoTestingProviders,
      ],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    return { fixture, element };
  }

  const tabs = (element: HTMLElement) =>
    [...element.querySelectorAll('a.app-nav__item')].map((tab) => tab.textContent?.trim());

  beforeEach(() => {
    localStorage.clear();
    // jsdom has none, and the menu and the banner of the base watch their size.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('puts the timer in the middle of five tabs', () => {
    expect(tabs(open(false).element)).toEqual(['Path', 'Training', 'Timer', 'My cubes', 'Stats']);
  });

  it('leads with the timer in the side menu', () => {
    expect(tabs(open(true).element)).toEqual(['Timer', 'Path', 'Training', 'My cubes', 'Stats']);
  });

  it('folds the side menu to its icons from the logo, and remembers it', () => {
    const { fixture, element } = open(true);
    const brand = element.querySelector('.app-nav__brand') as HTMLButtonElement;
    brand.click();
    fixture.detectChanges();

    expect(element.querySelector('.app-nav--collapsed')).not.toBeNull();
    expect(brand.getAttribute('aria-expanded')).toBe('false');
    expect(localStorage.getItem('rubiks-companion.nav-collapsed')).toBe('1');
  });

  it('keeps a side menu folded before the base', () => {
    localStorage.setItem('rubiks-companion.sidebar-collapsed', 'true');

    expect(open(true).element.querySelector('.app-nav--collapsed')).not.toBeNull();
  });

  it('hides the menus from a visitor', () => {
    expect(open(true, false).element.querySelector('app-nav')).toBeNull();
  });
});
