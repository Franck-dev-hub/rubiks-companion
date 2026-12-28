import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { stubDialog } from '../../../testing/dialog';
import { TrainerPage } from './trainer-page';

// Without the level beside it.
function nameIn(element: Element): string | undefined {
  return (element.querySelector('.level-name') ?? element).textContent?.trim();
}

describe('TrainerPage', () => {
  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  async function render() {
    TestBed.configureTestingModule({
      imports: [TrainerPage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: openLocalStore(`trainer-${Math.random()}`) },
      ],
    });
    const fixture = TestBed.createComponent(TrainerPage);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...element.querySelectorAll('.trainer__card .level-name')].map((each) =>
        each.textContent?.trim(),
      );
    const search = (text: string) => {
      const input = element.querySelector('input') as HTMLInputElement;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };

    return { fixture, element, names, search };
  }

  it('lists every set, each with its cases all new', async () => {
    const { element, names } = await render();

    expect(names()).toEqual([
      'Cross',
      'First layer',
      'Second layer',
      'Yellow cross',
      'Yellow edges',
      'Yellow corners placed',
      'Yellow corners turned',
      'F2L',
      '2-look OLL',
      '2-look PLL',
      'OLL',
      'PLL',
    ]);
    expect(element.querySelector('.trainer__states')?.textContent).toContain('7 new');
    expect(element.querySelectorAll('.trainer__card--new')).toHaveLength(12);
    expect(element.querySelector('.trainer__due')).toBeNull();
  });

  it('lists what it finds under the field, and leaves the page as it was', async () => {
    const { element, names, search } = await render();
    const found = () =>
      [...element.querySelectorAll('.trainer-search__name')].map((each) => nameIn(each));
    const before = names();
    search('T p');

    // "Three corners" too, for the "placed" of its set.
    expect(found()[0]).toBe('T-perm');
    expect(element.querySelector('.trainer-search__sets')?.textContent).toContain('2-look PLL');
    expect(names()).toEqual(before);
    search('perm');
    expect(found()).toHaveLength(21 + 2);
    search('perm T');
    expect(found()).toEqual(['T-perm']);
    search('PLL ja');
    expect(found()).toEqual(['Ja-perm']);
    search('2-look P');
    expect(found()[0]).toBe('2-look PLL');
    search('neighbour');
    expect(found()).toEqual(['Two neighbouring edges', 'Turn two neighbours']);
    search('OLL 27');
    expect(found()).toEqual(['Sune']);
  });

  it('closes the results with Escape', async () => {
    const { fixture, element, search } = await render();
    search('T p');
    element
      .querySelector('input')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(element.querySelector('.trainer-search__list')).toBeNull();
  });

  it('keeps the sets of the chosen method, and reads each level', async () => {
    const { fixture, element, names } = await render();
    element.querySelectorAll<HTMLElement>('.trainer-path__part')[1].click();
    fixture.detectChanges();
    [...element.querySelectorAll<HTMLElement>('.trainer-choices__option')]
      .find((each) => each.textContent?.trim().startsWith('ZZ'))!
      .click();
    fixture.detectChanges();

    expect(names()).toEqual(['2-look PLL', 'PLL']);
    expect(
      [...element.querySelectorAll('.trainer__card .set-level .visually-hidden')].map((each) =>
        each.textContent?.trim(),
      ),
    ).toEqual(['Intermediate', 'Advanced']);
  });

  it('numbers the steps of a method, in the order of a solve', async () => {
    localStorage.setItem('trainer-method', 'lbl');
    const { names } = await render();

    expect(names()).toEqual([
      '1. Cross',
      '2. First layer',
      '3. Second layer',
      '4. Yellow cross',
      '5. Yellow edges',
      '6. Yellow corners placed',
      '7. Yellow corners turned',
    ]);
  });

  it('pins the starred methods on top, the first starred first', async () => {
    const { fixture, element } = await render();
    element.querySelectorAll<HTMLElement>('.trainer-path__part')[1].click();
    fixture.detectChanges();
    const options = () =>
      [...element.querySelectorAll('.trainer-choices__option .trainer-choices__name')].map((each) =>
        nameIn(each),
      );
    const first = options()[1];
    const star = (name: string) => {
      element.querySelector<HTMLElement>(`[aria-label="Pin ${name}"]`)!.click();
      fixture.detectChanges();
    };
    star('ZZ');
    star('CFOP, last layer in 2 steps');
    expect(options().slice(0, 4)).toEqual([
      'All methods',
      'ZZ',
      'CFOP, last layer in 2 steps',
      first,
    ]);

    TestBed.tick();
    expect(JSON.parse(localStorage.getItem('trainer-favourites')!)).toEqual(['zz', 'cfop']);
    star('ZZ');
    expect(options().slice(0, 3)).toEqual(['All methods', 'CFOP, last layer in 2 steps', first]);
  });

  it('hides the sets with nothing due', async () => {
    const { fixture, element, names } = await render();
    const due = [...element.querySelectorAll<HTMLElement>('.progress-filter__option')].find(
      (each) => each.textContent?.includes('Due'),
    )!;
    expect(due.querySelector('.progress-filter__count')?.textContent).toBe('0');
    due.click();
    fixture.detectChanges();

    expect(names()).toEqual([]);
  });
});
