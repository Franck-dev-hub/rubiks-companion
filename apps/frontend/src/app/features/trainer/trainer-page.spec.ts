import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { TrainerPage } from './trainer-page';

describe('TrainerPage', () => {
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
      [...element.querySelectorAll('.trainer__card-name')].map((each) =>
        each.firstChild?.textContent?.trim(),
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

    expect(names()).toEqual(['2-look OLL', '2-look PLL', 'PLL']);
    expect(element.querySelector('.trainer__states')?.textContent).toContain('10 new');
  });

  it('finds a case in every set it belongs to', async () => {
    const { element, names, search } = await render();
    search('T p');

    expect(
      [...element.querySelectorAll('.trainer__case-name')].map((each) => each.textContent?.trim()),
    ).toEqual(['T-perm']);
    expect(names()).toEqual(['2-look PLL', 'PLL']);
  });

  it('finds a set by its name', async () => {
    const { names, search } = await render();
    search('2-look P');

    expect(names()).toEqual(['2-look PLL']);
  });

  it('keeps the sets of the chosen method, and reads each level', async () => {
    const { fixture, element, names } = await render();
    const zz = [...element.querySelectorAll('button')].find((each) =>
      each.textContent?.trim().startsWith('ZZ'),
    )!;
    zz.click();
    fixture.detectChanges();

    expect(names()).toEqual(['2-look PLL', 'PLL']);
    expect(
      [...element.querySelectorAll('.trainer__level')].map((each) => each.textContent?.trim()),
    ).toEqual(['Intermediate', 'Advanced']);
  });

  it('hides the sets with nothing due', async () => {
    const { fixture, element, names } = await render();
    const due = [...element.querySelectorAll('button')].find(
      (each) => each.textContent?.trim() === 'Due',
    )!;
    due.click();
    fixture.detectChanges();

    expect(names()).toEqual([]);
  });
});
