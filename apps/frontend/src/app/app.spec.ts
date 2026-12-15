import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../testing/transloco-testing';
import { App } from './app';

describe('App', () => {
  it('puts the timer in the middle of three tabs', () => {
    TestBed.configureTestingModule({
      imports: [App, ...translocoTesting()],
      providers: [provideRouter([]), ...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const tabs = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('a.app__tab:not(.app__settings)'),
    ];

    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['Training', 'Timer', 'Stats']);
  });

  it('folds the sidebar to its icons from the logo, and remembers it', () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App, ...translocoTesting()],
      providers: [provideRouter([]), ...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector('.app__brand') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(element.querySelector('.app--collapsed')).not.toBeNull();
    expect(element.querySelector('.app__brand')?.getAttribute('aria-label')).toBe(
      'Expand the menu',
    );
    expect(localStorage.getItem('rubiks-companion.sidebar-collapsed')).toBe('true');
  });
});
