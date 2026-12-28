import { TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../testing/dialog';
import { CubesService } from '../../shared/cubes/cubes.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { TimerPageHarness } from './timer-page.harness';

describe('SessionSheet', () => {
  const page = new TimerPageHarness();
  let cubes: CubesService;

  const texts = (selector: string): string[] =>
    [...page.element.querySelectorAll(selector)].map(
      (node) => node.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );
  function click(selector: string, label: string): void {
    const button = [...page.element.querySelectorAll<HTMLButtonElement>(selector)].find((each) =>
      each.textContent?.includes(label),
    );
    if (button === undefined) {
      throw new Error(`No ${selector} "${label}"`);
    }
    button.click();
    page.fixture.detectChanges();
  }
  const isOpen = (): boolean =>
    page.element.querySelector('.filter-sheet')?.hasAttribute('open') ?? false;

  beforeAll(stubDialog);
  beforeEach(async () => {
    localStorage.clear();
    await page.create();
    cubes = TestBed.inject(CubesService);
    await cubes.addCube('QiYi', 'pyram', false);
    page.fixture.detectChanges();
  });

  it('says the cube, the event and the session in the header', () => {
    expect(texts('.session-path__part')).toEqual([
      'Cube QiYi',
      'Event Standard',
      'Session Session 1',
    ]);
  });

  it('opens on the part tapped, and closes on the choice', () => {
    click('.session-path__part', 'Standard');
    expect(texts('.filter-sheet__title')).toEqual(['Which event?']);
    expect(page.element.querySelector('[aria-label="Back"]')).toBeNull();

    click('.session-path__part', 'QiYi');
    expect(texts('.filter-sheet__title')).toEqual(['Which cube?']);
    click('.session-sheet__option', '3x3x3');

    expect(isOpen()).toBe(false);
    expect(cubes.session()).toMatchObject({ event: '333', name: null });
  });

  it('lists the filters on a phone, and comes back to them after each choice', () => {
    click('.filter-bar', 'QiYi');
    expect(texts('.filter-sheet__field')).toEqual([
      'Cube QiYi',
      'Event Standard',
      'Session Session 1',
    ]);

    click('.filter-sheet__field', 'Cube');
    click('.session-sheet__option', '3x3x3');
    click('.filter-sheet__field', 'Event');
    expect(texts('.session-sheet__name')).toEqual(['Standard', 'One-handed', 'Blindfolded']);
    click('.session-sheet__option', 'One-handed');
    expect(isOpen()).toBe(true);
    expect(texts('.filter-sheet__field')[1]).toBe('Event One-handed');

    click('.filter-sheet__action', 'Done');
    expect(isOpen()).toBe(false);
    expect(cubes.session()).toMatchObject({ event: '333oh', name: null });
  });

  it('counts the solves of each cube, event and session, with the best time', async () => {
    const solves = TestBed.inject(SolvesService);
    cubes.select(cubes.sessions().find((session) => session.event === '333')!.id);
    for (const timeMs of [12_340, 10_050]) {
      await solves.add({ scramble: null, timeMs, penalty: 'none', source: 'manual' });
    }
    page.fixture.detectChanges();
    click('.session-path__part', 'Cube');
    expect(texts('.session-sheet__detail')).toEqual(['2 solves', 'Pyraminx', '0 solves']);

    click('.session-path__part', 'Event');
    expect(texts('.session-sheet__detail').slice(0, 2)).toEqual(['1 session', '2 solves']);
    expect(texts('.session-sheet__best')).toEqual(['PB 10.05']);
    click('.session-path__part', 'Session');
    expect(texts('.session-sheet__detail')).toEqual(['2 solves']);
    expect(texts('.session-sheet__best')).toEqual(['PB 10.05']);
  });
});
