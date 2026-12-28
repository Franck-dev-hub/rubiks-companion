import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { UndoService } from '../../core/undo.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { CubesService } from '../../shared/cubes/cubes.service';
import { CubesPage } from './cubes-page';

describe('CubesPage', () => {
  let fixture: ComponentFixture<CubesPage>;
  let element: HTMLElement;
  let cubes: CubesService;

  const texts = (selector: string): string[] =>
    [...element.querySelectorAll(selector)].map((node) => node.textContent?.trim() ?? '');

  function click(selector: string, label?: string): void {
    const buttons = [...element.querySelectorAll<HTMLElement>(selector)];
    const button =
      label === undefined ? buttons[0] : buttons.find((b) => b.textContent?.includes(label));
    if (button === undefined) {
      throw new Error(`No ${selector} "${label}"`);
    }
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
  }

  function type(value: string): void {
    const input = element.querySelector('input') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeAll(stubDialog);

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [CubesPage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`cubes-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
      ],
    });
    cubes = TestBed.inject(CubesService);
    await TestBed.inject(SolvesService).load();
    fixture = TestBed.createComponent(CubesPage);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const onTimer = (): string[] => texts('[aria-current="true"] .cube-card__session-name');
  const opened = (): string[] => texts('.cube-card__fold[aria-expanded="true"] .cube-card__name');

  it('unfolds the cube in hand on the session of the timer, with no text before the first solve', () => {
    expect(opened()).toEqual(['3x3x3']);
    expect(texts('.cube-card__event')).toHaveLength(3);
    expect(texts('.cube-card__event[aria-pressed="true"]')[0]).toContain('Standard');
    expect(onTimer()).toEqual(['Session 1']);
    expect(texts('.cube-card__detail')).toEqual([]);
  });

  it('counts every solve of a cube, with the best of its main event', async () => {
    const solves = TestBed.inject(SolvesService);
    const add = (timeMs: number) =>
      solves.add({ scramble: null, timeMs, penalty: 'none', source: 'manual' });
    await add(15_000);
    await add(14_320);
    cubes.selectEvent(cubes.cube()!.id, '333oh');
    await add(12_500);
    fixture.detectChanges();

    const details = () => texts('.cube-card__detail').map((text) => text.replace(/\s+/g, ' '));
    expect(details()).toEqual(['3 solves PB 14.32', '1 solve PB 12.50']);
    click('.cube-card__event', 'Standard');
    expect(details()).toEqual(['3 solves PB 14.32', '2 solves PB 14.32']);
  });

  it('shows an event without changing the timer, until a session is picked', () => {
    const first = cubes.session()!;
    click('.cube-card__event', 'Blindfolded');

    expect(onTimer()).toEqual([]);
    expect(cubes.session()?.id).toBe(first.id);
    click('.cube-card__session');
    expect(cubes.session()?.event).toBe('333bf');
    expect(onTimer()).toEqual(['Session 1']);
  });

  it('unfolds a cube without changing the one on the timer, framed even when folded', async () => {
    const first = cubes.session()!;
    await cubes.addCube('QiYi', 'pyram', false);
    cubes.select(first.id);
    fixture.detectChanges();
    click('.cube-card__fold', 'QiYi');
    click('.cube-card__fold', '3x3x3');

    expect(opened()).toEqual(['QiYi']);
    expect(cubes.session()?.id).toBe(first.id);
    expect(texts('.cubes-page__card--current .cube-card__name')).toEqual(['3x3x3']);
    expect(texts('.cube-card__fold[aria-current="true"] .cube-card__name')).toEqual(['3x3x3']);
  });

  it('creates a named session in the first colour no other session wears', async () => {
    click('.cube-card__event', 'One-handed');
    click('.cube-card__add', 'New session');
    expect(
      texts('.options-sheet__colour[aria-checked="true"] .options-sheet__colour-name'),
    ).toEqual(['Orange']);
    expect(texts('.options-sheet__used')[0]).toBe('Used by Session 1');
    type('  Roux  ');

    click('.options-sheet__primary');

    await vi.waitFor(() => expect(cubes.session()?.name).toBe('Roux'));
    expect(cubes.session()).toMatchObject({ event: '333oh', colour: 'orange' });
    fixture.detectChanges();
    expect(element.querySelector('dialog')?.hasAttribute('open')).toBe(false);
    expect(onTimer()).toEqual(['Roux']);
  });

  it('adds a cube, then comes back with it picked', async () => {
    click('.cubes-page__add', 'Add a cube');
    type('QiYi');
    click('.options-sheet__puzzle', 'Pyraminx');
    click('.options-sheet__switch');

    click('.options-sheet__primary');

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(opened()).toEqual(['3x3x3', 'QiYi']);
      expect(onTimer()).toEqual(['Session 1']);
    });
    expect(cubes.cube()?.name).toBe('QiYi');
    expect(texts('.cube-card__detail')).toEqual(['Pyraminx']);
    expect(element.querySelector('.cube-card__smart')?.getAttribute('aria-label')).toBe(
      'Smart cube',
    );
    expect(texts('.cube-card__detail')).not.toContain('Not a WCA event.');
    cubes.selectEvent(cubes.cube()!.id, 'pyramoh');
    fixture.detectChanges();
    expect(texts('.cube-card__detail')).toContain('Not a WCA event.');
  });

  it('loads a session on a tap', async () => {
    const other = await cubes.addSession(cubes.cubes()[0].id, '333', 'Roux', 'green');
    fixture.detectChanges();

    click('.cube-card__session', 'Roux');

    expect(cubes.session()?.id).toBe(other.id);
    expect(element.querySelector('dialog')?.hasAttribute('open')).toBe(false);
    expect(onTimer()).toEqual(['Roux']);
  });

  it('renames a session', async () => {
    click('[aria-label="Options for Session 1"]');
    expect(element.querySelector('.options-sheet__input')).toBeNull();
    click('[aria-label="Rename"]');
    type('Roux');

    click('.options-sheet__primary');

    await vi.waitFor(() => expect(cubes.session()?.name).toBe('Roux'));
  });

  it('leaves an empty default session when the last of an event goes, and undo takes it away', async () => {
    const solves = TestBed.inject(SolvesService);
    const first = cubes.session()!;
    await solves.add({ scramble: null, timeMs: 1000, penalty: 'none', source: 'manual' });
    const listed = (): string[] => cubes.sessionsOf(first.cubeId, '333').map((s) => s.id);
    fixture.detectChanges();

    click('[aria-label="Options for Session 1"]');
    click('.options-sheet__danger-button');

    await vi.waitFor(() => expect(listed()).not.toContain(first.id));
    expect(listed()).toEqual([cubes.session()?.id]);
    expect(solves.solves()).toEqual([]);

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(texts('.undo-toast__text')).toEqual(['Session 1 deleted']);
    });
    await TestBed.inject(UndoService).undo();

    expect(listed()).toEqual([first.id]);
    expect(solves.solves()).toHaveLength(1);
  });

  it('deletes a session with its solves, and undo brings back only those', async () => {
    const solves = TestBed.inject(SolvesService);
    const first = cubes.session()!;
    const roux = await cubes.addSession(first.cubeId, '333', 'Roux', 'green');
    cubes.select(roux.id);
    const solve = { scramble: null, timeMs: 1000, penalty: 'none', source: 'manual' } as const;
    await solves.add(solve);
    const before = await solves.add(solve);
    await solves.remove(before!.id);
    fixture.detectChanges();

    click('[aria-label="Options for Roux"]');
    click('.options-sheet__danger-button');

    const listed = (): string[] => cubes.sessionsOf(first.cubeId, '333').map((s) => s.id);
    await vi.waitFor(() => expect(listed()).toEqual([first.id]));
    expect(cubes.session()?.id).toBe(first.id);
    fixture.detectChanges();
    expect(texts('.undo-toast__text')).toEqual(['Session Roux deleted']);

    await TestBed.inject(UndoService).undo();

    expect(listed()).toEqual([first.id, roux.id]);
    expect(solves.counts().get(roux.id)).toBe(1);
  });

  it('deletes a cube with its sessions and solves, and undo brings them back', async () => {
    const solves = TestBed.inject(SolvesService);
    const first = cubes.session()!;
    const qiyi = await cubes.addCube('QiYi', 'pyram', false);
    const solve = { scramble: null, timeMs: 1000, penalty: 'none', source: 'manual' } as const;
    await solves.add(solve);
    await cubes.addSession(qiyi.id, 'pyram', 'Training', 'green');
    fixture.detectChanges();

    click('[aria-label="Options for QiYi"]');
    expect(texts('.options-sheet__loss-item')).toEqual(['QiYi', '4 sessions', '1 solve']);
    click('.options-sheet__danger-button');
    click('.options-sheet__keep');
    expect(cubes.cubes()).toHaveLength(2);
    click('.options-sheet__danger-button');
    click('.options-sheet__confirm-delete');

    await vi.waitFor(() => expect(cubes.cubes().map((c) => c.name)).toEqual([null]));
    expect(cubes.session()?.id).toBe(first.id);
    fixture.detectChanges();
    expect(texts('.undo-toast__text')).toEqual(['Cube QiYi deleted']);

    await TestBed.inject(UndoService).undo();

    expect(cubes.cubes().map((c) => c.name)).toEqual([null, 'QiYi']);
    expect(cubes.sessions().filter((s) => s.cubeId === qiyi.id)).toHaveLength(4);
    expect(solves.counts().get(cubes.sessionsOf(qiyi.id, 'pyram')[0].id)).toBe(1);
  });

  it('reorders cubes and sessions with arrows', async () => {
    const first = cubes.cubes()[0];
    const defaultSession = cubes.session()!;
    await cubes.addCube('QiYi', 'pyram', false);
    await cubes.addSession(first.id, '333', 'Roux', 'green');
    cubes.select(defaultSession.id);
    fixture.detectChanges();

    expect(element.querySelector('.cube-card__handle')).toBeNull();
    click('.cubes-page__arrange');
    expect(element.querySelector('.cube-card__handle')).not.toBeNull();
    click('[aria-label="Move 3x3x3 down"]');
    await vi.waitFor(() => expect(cubes.cubes().map((c) => c.name)).toEqual(['QiYi', null]));
    fixture.detectChanges();

    click('[aria-label="Move Roux up"]');

    await vi.waitFor(() =>
      expect(cubes.sessionsOf(first.id, '333').map((s) => s.name)).toEqual(['Roux', null]),
    );
  });

  it('keeps the cube in hand folded when it moves', async () => {
    const first = cubes.session()!;
    await cubes.addCube('QiYi', 'pyram', false);
    cubes.select(first.id);
    fixture.detectChanges();
    click('.cube-card__fold', '3x3x3');
    expect(opened()).toEqual([]);

    await cubes.reorderCubes(1, 0);
    fixture.detectChanges();

    expect(texts('.cube-card__name')).toEqual(['QiYi', '3x3x3']);
    expect(opened()).toEqual([]);
  });
});
