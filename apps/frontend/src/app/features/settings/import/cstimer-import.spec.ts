import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { CsTimerImport } from './cstimer-import';

// A made-up export: a cube session, and a trainer no WCA event matches.
const FILE = JSON.stringify({
  session1: [
    [[0, 9_870], "R U R' U'", '', 1_700_000_000],
    [[0, 10_100], 'F2 B2', '', 1_700_000_100],
  ],
  session2: [[[0, 2_000], "R U R'", '', 1_700_000_200]],
  properties: {
    sessionData: JSON.stringify({
      '1': { name: 'Blue cube', opt: {} },
      '2': { name: 'Last layer', opt: { scrType: 'pll' } },
    }),
  },
});

describe('CsTimerImport', () => {
  async function render() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [CsTimerImport, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`import-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
      ],
    });
    await TestBed.inject(SolvesService).load();
    const fixture = TestBed.createComponent(CsTimerImport);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((each) => each.textContent?.trim());

    return { fixture, element, text };
  }

  async function choose(fixture: { detectChanges(): void }, element: HTMLElement, content: string) {
    const input = element.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      value: [new File([content], 'export.txt')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cstimer-import__file-name')?.textContent?.trim()).toBe(
        'export.txt',
      );
    });
  }

  it('offers each csTimer session a new cube, and leaves the trainer out', async () => {
    const { fixture, element, text } = await render();

    await choose(fixture, element, FILE);

    expect(text('.cstimer-import__file-detail')).toEqual(['2 sessions, 3 solves']);
    expect(text('.cstimer-import__row-name')).toEqual(['Blue cube', 'Last layer']);
    const selects = [...element.querySelectorAll<HTMLSelectElement>('select')];
    expect(selects.map((select) => select.selectedOptions[0].textContent?.trim())).toEqual([
      'New cube: Blue cube',
      'Session 1',
      "Don't import",
    ]);
    expect(text('.cstimer-import__primary')).toEqual(['Import 2 solves']);
  });

  it('imports into the chosen places and says what came in', async () => {
    const { fixture, element, text } = await render();
    await choose(fixture, element, FILE);

    (element.querySelector('.cstimer-import__primary') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text('.cstimer-import__report')).toEqual(['2 solves imported.']);
    }, 10_000);
    const cube = TestBed.inject(CubesService)
      .cubes()
      .find((each) => each.name === 'Blue cube');
    expect(cube?.puzzle).toBe('333');
  });

  it('says so when the file is not a csTimer export', async () => {
    const { fixture, element, text } = await render();

    await choose(fixture, element, '{"other": true}');

    expect(text('.cstimer-import__error')).toEqual(['This file is not a csTimer export.']);
    expect(element.querySelector('.cstimer-import__row')).toBeNull();
  });
});
