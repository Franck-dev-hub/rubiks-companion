/* eslint-disable max-lines */
import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { UndoService } from '../../core/undo.service';
import { SolvesService } from '../solves/solves.service';
import { CubesService } from './cubes.service';
import { PickerSheet } from './picker-sheet';

describe('PickerSheet', () => {
  let fixture: ComponentFixture<PickerSheet>;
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
      imports: [PickerSheet, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`picker-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
      ],
    });
    cubes = TestBed.inject(CubesService);
    await cubes.load();
    fixture = TestBed.createComponent(PickerSheet);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.open();
    fixture.detectChanges();
  });

  it('shows the cubes, the events of the picked cube and its sessions', () => {
    expect(texts('.picker-sheet__option .picker-sheet__name')).toEqual(['3x3x3', 'Default']);
    expect(texts('.picker-sheet__segment')).toEqual(['Standard', 'One-handed', 'Blindfolded']);
    expect(texts('.picker-sheet__option .picker-sheet__detail')).toContain('0 solves');
  });

  it('starts on a new default session for an event that has none', async () => {
    click('.picker-sheet__segment', 'One-handed');
    expect(texts('.picker-sheet__hint')).toEqual([]);

    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.session()?.event).toBe('333oh'));
    expect(cubes.session()?.name).toBeNull();
  });

  it('creates a named session in the first colour no other session wears', async () => {
    click('.picker-sheet__add', 'New session');
    expect(texts('.picker-sheet__colour[aria-checked="true"] .picker-sheet__colour-name')).toEqual([
      'Yellow',
    ]);
    expect(texts('.picker-sheet__used')[0]).toBe('Used by Default');
    type('  Roux  ');

    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.session()?.name).toBe('Roux'));
    expect(cubes.session()).toMatchObject({ event: '333', colour: 'yellow' });
    fixture.detectChanges();
    expect(fixture.componentInstance.isOpen()).toBe(true);
    expect(texts('.picker-sheet__option[aria-current="true"] .picker-sheet__name')).toEqual([
      'Roux',
    ]);
  });

  it('adds a cube, then comes back with it picked', async () => {
    click('.picker-sheet__add', 'Add a cube');
    type('QiYi');
    click('.picker-sheet__puzzle', 'Pyraminx');
    click('.picker-sheet__switch');

    click('.picker-sheet__primary');

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(texts('.picker-sheet__option[aria-pressed="true"] .picker-sheet__name')).toEqual([
        'QiYi',
      ]);
      expect(texts('.picker-sheet__option[aria-current="true"] .picker-sheet__name')).toEqual([
        'Default',
      ]);
    });
    expect(texts('.picker-sheet__detail')[1]).toBe('Pyraminx');
    expect(element.querySelector('.picker-sheet__smart')?.getAttribute('aria-label')).toBe(
      'Smart cube',
    );
    expect(texts('.picker-sheet__segment')).toEqual(['Standard', 'One-handed', 'Blindfolded']);
    expect(texts('.picker-sheet__detail')).not.toContain('Not a WCA event.');
    click('.picker-sheet__segment', 'One-handed');
    expect(texts('.picker-sheet__detail')).toContain('Not a WCA event.');
  });

  it('loads the session last used on a picked cube and event at once', async () => {
    const first = cubes.session()!;
    const qiyi = await cubes.addCube('QiYi', 'pyram', false);
    const training = await cubes.addSession(qiyi.id, 'pyram', 'Training', 'green');
    const blind = await cubes.addSession(qiyi.id, 'pyrambf', 'Blind', 'red');
    cubes.select(training.id);
    cubes.select(first.id);
    fixture.componentInstance.open();
    fixture.detectChanges();

    click('.picker-sheet__option', 'QiYi');
    expect(cubes.session()?.id).toBe(training.id);

    click('.picker-sheet__segment', 'Blindfolded');
    expect(cubes.session()?.id).toBe(blind.id);

    click('.picker-sheet__option', '3x3x3');
    click('.picker-sheet__option', 'QiYi');
    expect(cubes.session()?.id).toBe(blind.id);

    click('.picker-sheet__segment', 'Standard');
    expect(cubes.session()?.id).toBe(training.id);

    click('.picker-sheet__segment', 'One-handed');
    expect(cubes.session()?.id).toBe(training.id);
    expect(element.querySelector('.picker-sheet__primary')).not.toBeNull();
  });

  it('loads a session on a tap and stays open, with no start button', async () => {
    const other = await cubes.addSession(cubes.cubes()[0].id, '333', 'Roux', 'green');
    fixture.detectChanges();
    expect(element.querySelector('.picker-sheet__primary')).toBeNull();

    click('.picker-sheet__option', 'Roux');

    expect(cubes.session()?.id).toBe(other.id);
    expect(fixture.componentInstance.isOpen()).toBe(true);
    expect(texts('.picker-sheet__option[aria-current="true"] .picker-sheet__name')).toEqual([
      'Roux',
    ]);
  });

  it('renames a session', async () => {
    click('[aria-label="Options for Default"]');
    expect(element.querySelector('.picker-sheet__input')).toBeNull();
    click('[aria-label="Rename"]');
    type('Roux');

    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.session()?.name).toBe('Roux'));
  });

  it('deletes the last session of a cube, which records into a new one later', async () => {
    const solves = TestBed.inject(SolvesService);
    const cube = cubes.cube()!;
    const first = cubes.session()!;

    click('[aria-label="Options for Default"]');
    click('.picker-sheet__danger-button');

    await vi.waitFor(() => expect(cubes.sessions()).toEqual([]));
    expect(cubes.session()).toBeNull();
    expect(cubes.cube()?.id).toBe(cube.id);
    expect(cubes.event()?.id).toBe('333');

    const solve = await solves.add({
      scramble: null,
      timeMs: 1000,
      penalty: 'none',
      source: 'manual',
    });
    expect(solve?.sessionId).not.toBe(first.id);
    expect(cubes.session()?.id).toBe(solve?.sessionId);
    expect(cubes.session()?.cubeId).toBe(cube.id);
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
    click('.picker-sheet__danger-button');

    await vi.waitFor(() => expect(cubes.sessions().map((s) => s.id)).toEqual([first.id]));
    expect(cubes.session()?.id).toBe(first.id);
    fixture.detectChanges();
    expect(texts('.undo-toast__text')).toEqual(['Session Roux deleted']);

    await TestBed.inject(UndoService).undo();

    expect(cubes.sessions().map((s) => s.id)).toEqual([first.id, roux.id]);
    expect(solves.counts().get(roux.id)).toBe(1);
  });

  it('edits a cube, and keeps the last one', async () => {
    click('[aria-label="Options for 3x3x3"]');
    expect(element.querySelector('.picker-sheet__danger-button')).toBeNull();
    click('[aria-label="Rename"]');
    fixture.detectChanges();
    expect(document.activeElement?.classList).toContain('picker-sheet__input--title');
    type('GAN 356');
    click('.picker-sheet__switch');

    click('.picker-sheet__primary');

    await vi.waitFor(() =>
      expect(cubes.cubes()[0]).toMatchObject({ name: 'GAN 356', smart: true }),
    );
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
    expect(texts('.picker-sheet__loss-item')).toEqual(['QiYi', '2 sessions', '1 solve']);
    click('.picker-sheet__danger-button');
    click('.picker-sheet__keep');
    expect(cubes.cubes()).toHaveLength(2);
    click('.picker-sheet__danger-button');
    click('.picker-sheet__confirm-delete');

    await vi.waitFor(() => expect(cubes.cubes().map((c) => c.name)).toEqual([null]));
    expect(cubes.session()?.id).toBe(first.id);
    fixture.detectChanges();
    expect(texts('.undo-toast__text')).toEqual(['Cube QiYi deleted']);

    await TestBed.inject(UndoService).undo();

    expect(cubes.cubes().map((c) => c.name)).toEqual([null, 'QiYi']);
    expect(cubes.sessions().filter((s) => s.cubeId === qiyi.id)).toHaveLength(2);
    expect(solves.counts().get(cubes.sessionsOf(qiyi.id, 'pyram')[0].id)).toBe(1);
  });

  it('reorders cubes and sessions with arrows', async () => {
    const first = cubes.cubes()[0];
    const defaultSession = cubes.session()!;
    await cubes.addCube('QiYi', 'pyram', false);
    await cubes.addSession(first.id, '333', 'Roux', 'green');
    cubes.select(defaultSession.id);
    fixture.componentInstance.open();
    fixture.detectChanges();

    click('[aria-label="Arrange"]');
    click('[aria-label="Move down"]');
    await vi.waitFor(() => expect(cubes.cubes().map((c) => c.name)).toEqual(['QiYi', null]));
    fixture.detectChanges();

    [...element.querySelectorAll<HTMLButtonElement>('[aria-label="Move up"]')].at(-1)!.click();

    await vi.waitFor(() =>
      expect(cubes.sessionsOf(first.id, '333').map((s) => s.name)).toEqual(['Roux', null]),
    );
  });

  it('paints the icon and sets face colours, saved with the cube', async () => {
    click('[aria-label="Options for 3x3x3"]');
    click('.picker-sheet__swatch-button[aria-label="#d0343b"]');
    click('[aria-label="Icon square 5"]');
    click('[aria-label="Up face"]');
    const text = element.querySelector(
      '[aria-label="Custom colour, #rrggbb or rgb(r, g, b)"][type="text"]',
    ) as HTMLInputElement;
    text.value = 'rgb(255, 0, 16)';
    text.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()[0].colours?.['U']).toBe('#ff0010'));
    expect(cubes.cubes()[0].colours?.['F']).toBe('#16a05a');
    expect(cubes.cubes()[0].icon?.[4]).toBe('#d0343b');
    expect(cubes.cubes()[0].icon?.[0]).toBe('#ffffff');
  });

  it('paints and picks faces with the keyboard alone', async () => {
    click('[aria-label="Options for 3x3x3"]');
    const key = (selector: string, value: string): void => {
      element
        .querySelector(selector)
        ?.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true }));
      fixture.detectChanges();
    };

    key('.picker-sheet__area', 'ArrowDown');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Icon square 4');
    key('.picker-sheet__area', '4');
    key('.picker-sheet__area[tabindex="0"]', 'Enter');
    key('.picker-sheet__face', 'b');
    expect(element.querySelector('[aria-label="Back face"]')?.getAttribute('tabindex')).toBe('0');
    key('.picker-sheet__face[tabindex="0"]', '8');

    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()[0].colours?.['B']).toBe('#7a4fd0'));
    expect(cubes.cubes()[0].icon?.[3]).toBe('#f07a1a');
  });

  it('keeps the brushes still when a face colour changes, and paints a custom colour', async () => {
    click('[aria-label="Options for 3x3x3"]');
    const brushes = (): string[] =>
      [
        ...element.querySelectorAll('.picker-sheet__paint')[0].querySelectorAll('[role="radio"]'),
      ].map((swatch) => swatch.getAttribute('aria-label') ?? '');
    const before = brushes();
    click('[aria-label="Front face"]');
    click('.picker-sheet__swatch-button[aria-label="Blue"]');
    expect(brushes()).toEqual(before);

    const text = element.querySelector(
      '[aria-label="Custom brush colour, #rrggbb or rgb(r, g, b)"][type="text"]',
    ) as HTMLInputElement;
    text.value = '#123456';
    text.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click('[aria-label="Icon square 1"]');
    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()[0].icon?.[0]).toBe('#123456'));
    expect(cubes.cubes()[0].colours?.['F']).toBe('#2361d1');
  });

  it('refuses a colour it cannot read, and says the format', () => {
    click('[aria-label="Options for 3x3x3"]');
    const text = element.querySelector(
      '[aria-label="Custom colour, #rrggbb or rgb(r, g, b)"][type="text"]',
    ) as HTMLInputElement;
    text.value = 'red; background: url(x)';
    text.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(text.getAttribute('aria-invalid')).toBe('true');
    expect(texts('.picker-sheet__error')).toEqual(['Type a colour as #rrggbb or rgb(r, g, b).']);
  });

  it('colours each face of a megaminx, read as a grid from the keyboard', async () => {
    await cubes.addCube('X-Man', 'minx', false);
    fixture.detectChanges();
    click('[aria-label="Options for X-Man"]');

    const faces = [...element.querySelectorAll<HTMLButtonElement>('.picker-sheet__face')];
    expect(faces.map((face) => face.getAttribute('aria-label'))).toEqual(
      Array.from({ length: 12 }, (_, index) => `Face ${index + 1}`),
    );
    faces[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(element.querySelector('.picker-sheet__face--checked')?.getAttribute('aria-label')).toBe(
      'Face 5',
    );
    click('.picker-sheet__swatch-button[aria-label="Grey"]');
    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()[1].colours?.['BR']).toBe('#8a929c'));
    expect(Object.keys(cubes.cubes()[1].colours ?? {})).toHaveLength(12);
  });

  it('says pairing needs Chrome or Edge where the browser has no Web Bluetooth', () => {
    click('[aria-label="Options for 3x3x3"]');

    expect(texts('.picker-sheet__detail')).toContain('Needs Chrome or Edge');
  });

  it('names a cube left blank after its puzzle', async () => {
    click('.picker-sheet__add', 'Add a cube');
    type('   ');
    click('.picker-sheet__puzzle', '4x4x4');

    click('.picker-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()).toHaveLength(2));
    expect(cubes.cubes()[1]).toMatchObject({ name: null, puzzle: '444' });
  });
});
