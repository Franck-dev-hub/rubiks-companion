import { TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../../testing/dialog';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { TimerPageHarness } from '../timer-page.harness';

describe('SessionTree', () => {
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
    page.element.querySelector('.session-tree')?.hasAttribute('open') ?? false;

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

  it('folds each level once chosen, and closes on the session', () => {
    click('.session-path__part', 'QiYi');
    expect(texts('.session-tree__title')).toEqual(['Which cube?']);

    click('.session-tree__option', '3x3x3');
    expect(texts('.session-tree__title')).toEqual(['Which event?']);
    expect(texts('.session-tree__fold-name')).toEqual(['3x3x3']);
    expect(texts('.session-tree__option .session-tree__name')).toEqual([
      'Standard',
      'One-handed',
      'Blindfolded',
    ]);

    click('.session-tree__option', 'One-handed');
    expect(texts('.session-tree__title')).toEqual(['Which session?']);
    expect(texts('.session-tree__fold-name')).toEqual(['3x3x3', 'One-handed']);

    click('.session-tree__option', 'Session 1');
    expect(isOpen()).toBe(false);
    expect(cubes.session()).toMatchObject({ event: '333oh', name: null });
  });

  it('opens straight on the tapped part, and unfolds a level already chosen', () => {
    click('.session-path__part', 'Session 1');
    expect(texts('.session-tree__title')).toEqual(['Which session?']);

    click('.session-tree__fold', 'QiYi');

    expect(texts('.session-tree__title')).toEqual(['Which cube?']);
    expect(texts('.session-tree__option .session-tree__name')).toEqual(['3x3x3', 'QiYi']);
  });

  it('counts the solves of each cube, event and session, with the best time', async () => {
    const solves = TestBed.inject(SolvesService);
    cubes.select(cubes.sessions().find((session) => session.event === '333')!.id);
    for (const timeMs of [12_340, 10_050]) {
      await solves.add({ scramble: null, timeMs, penalty: 'none', source: 'manual' });
    }
    page.fixture.detectChanges();
    click('.session-path__part', 'Cube');
    expect(texts('.session-tree__option .session-tree__detail')).toEqual([
      '2 solves',
      'Pyraminx',
      '0 solves',
    ]);

    click('.session-tree__option', '3x3x3');
    expect(texts('.session-tree__option .session-tree__detail').slice(0, 3)).toEqual([
      '1 session',
      '2 solves',
      'best 10.05',
    ]);
    click('.session-tree__option', 'Standard');
    expect(texts('.session-tree__option .session-tree__detail')).toEqual([
      '2 solves',
      'best 10.05',
    ]);
  });
});
