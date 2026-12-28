import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { SolvesService } from '../../shared/solves/solves.service';
import { CubesService } from '../../shared/cubes/cubes.service';
import { CubesPage } from './cubes-page';

describe('OptionsSheet', () => {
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
          useValue: openLocalStore(`sheet-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
      ],
    });
    cubes = TestBed.inject(CubesService);
    await TestBed.inject(SolvesService).load();
    fixture = TestBed.createComponent(CubesPage);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('edits a cube, and keeps the last one', async () => {
    click('[aria-label="Options for 3x3x3"]');
    expect(element.querySelector('.options-sheet__danger-button')).toBeNull();
    click('[aria-label="Rename"]');
    fixture.detectChanges();
    expect(document.activeElement?.classList).toContain('options-sheet__input--title');
    type('GAN 356');
    click('.options-sheet__switch');

    click('.options-sheet__primary');

    await vi.waitFor(() =>
      expect(cubes.cubes()[0]).toMatchObject({ name: 'GAN 356', smart: true }),
    );
  });

  it('names a cube left blank after its puzzle', async () => {
    click('.cubes-page__add', 'Add a cube');
    type('   ');
    click('.options-sheet__puzzle', '4x4x4');

    click('.options-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()).toHaveLength(2));
    expect(cubes.cubes()[1]).toMatchObject({ name: null, puzzle: '444' });
  });

  it('paints the icon and sets face colours, saved with the cube', async () => {
    click('[aria-label="Options for 3x3x3"]');
    click('.options-sheet__swatch-button[aria-label="#d0343b"]');
    click('[aria-label="Icon square 5"]');
    click('[aria-label="Up face"]');
    const text = element.querySelector(
      '[aria-label="Custom colour, #rrggbb or rgb(r, g, b)"][type="text"]',
    ) as HTMLInputElement;
    text.value = 'rgb(255, 0, 16)';
    text.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    click('.options-sheet__primary');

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

    key('.options-sheet__area', 'ArrowDown');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Icon square 4');
    key('.options-sheet__area', '4');
    key('.options-sheet__area[tabindex="0"]', 'Enter');
    key('.options-sheet__face', 'b');
    expect(element.querySelector('[aria-label="Back face"]')?.getAttribute('tabindex')).toBe('0');
    key('.options-sheet__face[tabindex="0"]', '8');

    click('.options-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()[0].colours?.['B']).toBe('#7a4fd0'));
    expect(cubes.cubes()[0].icon?.[3]).toBe('#f07a1a');
  });

  it('keeps the brushes still when a face colour changes, and paints a custom colour', async () => {
    click('[aria-label="Options for 3x3x3"]');
    const brushes = (): string[] =>
      [
        ...element.querySelectorAll('.options-sheet__paint')[0].querySelectorAll('[role="radio"]'),
      ].map((swatch) => swatch.getAttribute('aria-label') ?? '');
    const before = brushes();
    click('[aria-label="Front face"]');
    click('.options-sheet__swatch-button[aria-label="Blue"]');
    expect(brushes()).toEqual(before);

    const text = element.querySelector(
      '[aria-label="Custom brush colour, #rrggbb or rgb(r, g, b)"][type="text"]',
    ) as HTMLInputElement;
    text.value = '#123456';
    text.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click('[aria-label="Icon square 1"]');
    click('.options-sheet__primary');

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
    expect(texts('.options-sheet__error')).toEqual(['Type a colour as #rrggbb or rgb(r, g, b).']);
  });

  it('colours each face of a megaminx, read as a grid from the keyboard', async () => {
    await cubes.addCube('X-Man', 'minx', false);
    fixture.detectChanges();
    click('[aria-label="Options for X-Man"]');

    const faces = [...element.querySelectorAll<HTMLButtonElement>('.options-sheet__face')];
    expect(faces.map((face) => face.getAttribute('aria-label'))).toEqual(
      Array.from({ length: 12 }, (_, index) => `Face ${index + 1}`),
    );
    faces[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(element.querySelector('.options-sheet__face--checked')?.getAttribute('aria-label')).toBe(
      'Face 5',
    );
    click('.options-sheet__swatch-button[aria-label="Grey"]');
    click('.options-sheet__primary');

    await vi.waitFor(() => expect(cubes.cubes()[1].colours?.['BR']).toBe('#8a929c'));
    expect(Object.keys(cubes.cubes()[1].colours ?? {})).toHaveLength(12);
  });

  it('says pairing needs Chrome or Edge where the browser has no Web Bluetooth', () => {
    click('[aria-label="Options for 3x3x3"]');

    expect(texts('.options-sheet__detail')).toContain('Needs Chrome or Edge');
  });
});
