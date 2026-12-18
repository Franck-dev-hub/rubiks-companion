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

  describe('version', () => {
    async function open(
      collapsed: boolean,
      answer = async () => Response.json({ version: 'v0.1.2' }),
    ) {
      localStorage.setItem('rubiks-companion.sidebar-collapsed', String(collapsed));
      vi.stubGlobal('fetch', vi.fn(answer));
      TestBed.configureTestingModule({
        imports: [App, ...translocoTesting()],
        providers: [provideRouter([]), ...translocoTestingProviders],
      });
      const fixture = TestBed.createComponent(App);
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      const nav = (fixture.nativeElement as HTMLElement).querySelector('.app__nav') as HTMLElement;

      return { nav, version: nav.querySelector('.app__version') };
    }

    afterEach(() => {
      vi.unstubAllGlobals();
      localStorage.clear();
    });

    it('closes the menu, after the settings, in full', async () => {
      const { nav, version } = await open(false);

      expect(nav.lastElementChild).toBe(version);
      expect(version?.previousElementSibling?.classList).toContain('app__settings');
      expect(version?.textContent?.trim()).toBe('v0.1.2');
      expect(version?.closest('a, button')).toBeNull();
    });

    it('keeps the major version alone in the folded menu', async () => {
      const { version } = await open(true);

      expect(version?.textContent?.trim()).toBe('v0');
    });

    it('shows dev when no version is served', async () => {
      const { version } = await open(false, async () => new Response('', { status: 404 }));

      expect(version?.textContent?.trim()).toBe('dev');
    });
  });
});
