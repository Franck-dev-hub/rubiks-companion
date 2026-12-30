import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { SolvesService } from '../../shared/solves/solves.service';
import { BeginnerPage } from './beginner-page';
import { FirstCube } from './first-cube';
import { PathPage } from './path-page';
import { PATH_STEPS } from './path-steps';
import { PathService } from './path.service';

describe('the pages of the path', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    localStorage.clear();
    // jsdom does not lay out: nothing to observe.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  async function open(url: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: openLocalStore(`path-${Math.random()}`) },
        provideRouter([
          { path: 'en-GB/path', component: PathPage },
          { path: 'en-GB/path/beginner', component: BeginnerPage },
          { path: 'en-GB/path/first-cube', component: FirstCube },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create(url);

    return harness.fixture.nativeElement as HTMLElement;
  }
  const lands = (url: string): Promise<void> =>
    vi.waitFor(() => {
      harness.detectChanges();
      expect(TestBed.inject(Router).url).toBe(url);
    });
  const at = (step: number, kind: string): void => {
    localStorage.setItem('path-step', String(step));
    localStorage.setItem('path-kind', kind);
  };

  it('asks a newcomer where they are, and takes a beginner to their steps', async () => {
    const element = await open('/en-GB/path');
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(element.querySelectorAll('.path-start__choice')).toHaveLength(2);
    });
    element.querySelector<HTMLButtonElement>('.path-start__choice')!.click();

    await lands('/en-GB/path/beginner');
  });

  it('ends on a page of its own, and the path then opens on the times', async () => {
    at(PATH_STEPS.length - 1, 'beginner');
    await open('/en-GB/path/beginner');
    const path = TestBed.inject(PathService);
    path.goTo(PATH_STEPS.length);

    await lands('/en-GB/path/first-cube');
    expect(path.kind()).toBe('solver');
    expect(localStorage.getItem('solving-method')).toBe('lbl');
  });

  it('starts the steps over once they are done', async () => {
    at(PATH_STEPS.length, 'solver');
    await open('/en-GB/path/beginner');

    expect(TestBed.inject(PathService).atStart()).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/en-GB/path/beginner');
  });

  it('shows the times to who stopped on the last page', async () => {
    at(PATH_STEPS.length, 'beginner');
    await open('/en-GB/path');
    await lands('/en-GB/path');

    expect(TestBed.inject(PathService).kind()).toBe('solver');
  });

  it('keeps the last page for a cube that is done', async () => {
    at(3, 'solver');
    await open('/en-GB/path/first-cube');

    await lands('/en-GB/path');
  });

  it('shows another method without changing that of the user or their solves', async () => {
    localStorage.setItem('path-kind', 'solver');
    localStorage.setItem('solving-method', 'cfop');
    localStorage.setItem('path-usual-times', '{"cfop":4500}');
    HTMLElement.prototype.hidePopover = vi.fn();
    const element = await open('/en-GB/path');
    const step = () => element.querySelector('.path-pace__step--on .path-pace__goal')?.textContent;
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(step()).toContain('45 s');
    });

    [...element.querySelectorAll('li')]
      .find((each) => each.textContent?.trim() === 'Roux')!
      .click();
    harness.detectChanges();

    expect(step()).toContain('3:00');
    expect(localStorage.getItem('solving-method')).toBe('cfop');
    expect(TestBed.inject(SolvesService).live()).toEqual([]);
  });
});
