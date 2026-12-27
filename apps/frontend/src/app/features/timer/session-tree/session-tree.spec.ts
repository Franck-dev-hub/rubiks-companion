import { TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../../testing/dialog';
import { CubesService } from '../../../shared/cubes/cubes.service';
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
      'Session Default',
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

    click('.session-tree__option', 'Default');
    expect(isOpen()).toBe(false);
    expect(cubes.session()).toMatchObject({ event: '333oh', name: null });
  });

  it('opens straight on the tapped part, and unfolds a level already chosen', () => {
    click('.session-path__part', 'Default');
    expect(texts('.session-tree__title')).toEqual(['Which session?']);

    click('.session-tree__fold', 'QiYi');

    expect(texts('.session-tree__title')).toEqual(['Which cube?']);
    expect(texts('.session-tree__option .session-tree__name')).toEqual(['3x3x3', 'QiYi']);
  });
});
