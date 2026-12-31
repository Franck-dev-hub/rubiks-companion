import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { LOCAL_STORE, defaultCubeAndSession, openLocalStore } from '../../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { writeBackup } from '../backup/backup';
import { TimesImport } from './times-import';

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

describe('TimesImport', () => {
  const { scrollIntoView } = Element.prototype;

  // jsdom has no scrollIntoView.
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  async function render() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TimesImport, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`import-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
      ],
    });
    await TestBed.inject(SolvesService).load();
    const fixture = TestBed.createComponent(TimesImport);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((each) => each.textContent?.trim());

    return { fixture, element, text };
  }

  function pick(element: HTMLElement, content: string) {
    const input = element.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      value: [new File([content], 'export.txt')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
  }

  async function choose(fixture: { detectChanges(): void }, element: HTMLElement, content: string) {
    pick(element, content);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.times-import__file-name')?.textContent?.trim()).toBe(
        'export.txt',
      );
      expect(element.querySelector<HTMLInputElement>('input[type="file"]')?.disabled).toBe(false);
    });
  }

  it('offers each csTimer session a new cube, and leaves the trainer out', async () => {
    const { fixture, element, text } = await render();

    await choose(fixture, element, FILE);

    expect(text('.times-import__file-detail')).toEqual(['2 sessions, 3 solves']);
    expect(text('.import-card__name')).toEqual(['Blue cube', 'Last layer']);
    expect(text('.import-card__place')).toEqual(['New cube', 'Not imported']);
    expect(text('.import-card__pill')).toEqual(['PB 9.87', 'Training']);
    expect(element.querySelector('select')).toBeNull();

    (element.querySelector('.import-card__head') as HTMLButtonElement).click();
    fixture.detectChanges();

    const selects = [...element.querySelectorAll<HTMLSelectElement>('select')];
    expect(selects.map((select) => select.selectedOptions[0].textContent?.trim())).toEqual([
      'New cube',
    ]);
    expect(element.querySelector<HTMLInputElement>('input[type="text"]')?.value).toBe('Blue cube');
    expect(text('.times-import__primary')).toEqual(['Import 2 solves']);
  });

  it('shows the best averages of an open session, a +2 counted', async () => {
    const { fixture, element, text } = await render();
    const solve = (time: number, penalty = 0) => [[penalty, time], 'R U', '', 1_700_000_000];

    await choose(
      fixture,
      element,
      JSON.stringify({
        session1: [solve(9_000, 2_000), solve(12_000), solve(13_000), solve(14_000), solve(20_000)],
        properties: { sessionData: { '1': { name: 'Blue cube', opt: {} } } },
      }),
    );

    expect(text('.import-card__pill')).toEqual(['PB 11.00']);

    (element.querySelector('.import-card__head') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(text('.import-card__pill')).toEqual(['PB 11.00', 'ao5 13.00']);
  });

  it('imports into the chosen places and says what came in', async () => {
    const { fixture, element, text } = await render();
    await choose(fixture, element, FILE);

    (element.querySelector('.times-import__primary') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text('.times-import__report')).toEqual(['2 solves imported.']);
    }, 10_000);
    const cube = TestBed.inject(CubesService)
      .cubes()
      .find((each) => each.name === 'Blue cube');
    expect(cube?.puzzle).toBe('333');
  });

  it('puts the open card above the others, then back in its place', async () => {
    const { fixture, element, text } = await render();
    await choose(fixture, element, FILE);
    const press = (at: number) => {
      element.querySelectorAll<HTMLButtonElement>('.import-card__head')[at].click();
      fixture.detectChanges();
    };

    press(1);
    expect(text('.import-card__name')).toEqual(['Last layer', 'Blue cube']);

    press(0);
    expect(text('.import-card__name')).toEqual(['Blue cube', 'Last layer']);
  });

  it('gives the new cube the name typed on its card', async () => {
    const { fixture, element, text } = await render();
    await choose(fixture, element, FILE);
    (element.querySelector('.import-card__head') as HTMLButtonElement).click();
    fixture.detectChanges();
    const input = element.querySelector('input[type="text"]') as HTMLInputElement;
    input.value = 'GAN 12';
    input.dispatchEvent(new Event('input'));

    (element.querySelector('.times-import__primary') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text('.times-import__report')).toEqual(['2 solves imported.']);
    }, 10_000);
    expect(
      TestBed.inject(CubesService)
        .cubes()
        .map((each) => each.name),
    ).toContain('GAN 12');
  });

  it('loads a backup at once, with no question', async () => {
    const { fixture, element, text } = await render();
    const { cube, session } = defaultCubeAndSession(1_000);
    const backup = writeBackup(
      {
        cubes: [{ ...cube, name: 'Saved cube' }],
        sessions: [session],
        solves: [],
        drills: [],
        caseNotes: [],
        caseStates: [],
      },
      3_000,
    );

    pick(element, backup);

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text('.times-import__report')).toEqual(['Backup loaded, no new time.']);
    });
    expect(element.querySelector('.times-import__row')).toBeNull();
    expect(
      TestBed.inject(CubesService)
        .cubes()
        .map((each) => each.name),
    ).toEqual(['Saved cube']);
  });

  it('says so when the file is neither a backup nor a csTimer export', async () => {
    const { fixture, element, text } = await render();

    await choose(fixture, element, '{"other": true}');

    expect(text('.times-import__error')).toEqual([
      "File not recognised. Choose a Rubik's Companion backup or a csTimer export.",
    ]);
    expect(element.querySelector('.times-import__row')).toBeNull();
  });
});
