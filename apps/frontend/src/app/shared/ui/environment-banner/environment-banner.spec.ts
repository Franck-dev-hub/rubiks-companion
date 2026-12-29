import { TestBed } from '@angular/core/testing';
import en from '../../../../../public/i18n/ui/en-GB.json';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import { AppEnvironment, AppVersionService } from '../../../core/version/app-version.service';
import { EnvironmentBanner } from './environment-banner';

describe('EnvironmentBanner', () => {
  // jsdom has no Web Animations: each test says whether motion is allowed.
  const allowMotion = (allowed: boolean) => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: !allowed } as MediaQueryList);
    const animate = vi.fn();
    HTMLElement.prototype.animate = animate;

    return animate;
  };

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    // The test files share one jsdom: a fake left here would break the next one.
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: translocoTesting({ 'en-GB': {}, 'ui/en-GB': en }),
      providers: [translocoTestingProviders],
    });
  });

  const render = (environment: AppEnvironment) => {
    TestBed.inject(AppVersionService).environment.set(environment);
    const fixture = TestBed.createComponent(EnvironmentBanner);
    fixture.detectChanges();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  };

  it('names the environment in dev and in preprod', () => {
    const label = (environment: AppEnvironment) =>
      render(environment)
        .element.querySelector(`.environment-banner--${environment}`)
        ?.textContent?.trim();

    expect(label('dev')).toBe(en.environment.dev);
    expect(label('preprod')).toBe(en.environment.preprod);
  });

  it('folds to an arrow on a click, keeps the name for screen readers, and unfolds on the next', async () => {
    allowMotion(false);
    const { fixture, element } = render('preprod');
    const tab = () => element.querySelector<HTMLButtonElement>('.environment-banner__tab');

    tab()?.click();
    await fixture.whenStable();
    expect(element.querySelector('.environment-banner--folded')).not.toBeNull();
    expect(tab()?.textContent?.trim()).toBe('');
    expect(tab()?.getAttribute('aria-label')).toBe(en.environment.preprod);
    expect(tab()?.getAttribute('aria-expanded')).toBe('false');

    tab()?.click();
    await fixture.whenStable();
    expect(element.querySelector('.environment-banner--folded')).toBeNull();
    expect(tab()?.textContent?.trim()).toBe(en.environment.preprod);
  });

  it('slides between the centre and the corner, unless motion is reduced', async () => {
    const animate = allowMotion(true);
    const { fixture, element } = render('dev');

    element.querySelector<HTMLButtonElement>('.environment-banner__tab')?.click();
    await fixture.whenStable();
    expect(animate).toHaveBeenCalledOnce();
  });

  it('shows nothing in prod', () => {
    expect(render('prod').element.querySelector('.environment-banner')).toBeNull();
  });
});
