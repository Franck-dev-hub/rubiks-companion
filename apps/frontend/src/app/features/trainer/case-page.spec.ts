import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { CasePage } from './case-page';

describe('CasePage', () => {
  async function render(caseId: string) {
    const store = openLocalStore(`case-${Math.random()}`);
    TestBed.configureTestingModule({
      imports: [CasePage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: store },
      ],
    });
    const fixture = TestBed.createComponent(CasePage);
    fixture.componentRef.setInput('set', 'pll');
    fixture.componentRef.setInput('caseId', caseId);
    const element = fixture.nativeElement as HTMLElement;
    const lines = () =>
      [...element.querySelectorAll('.case-hint__line')].map((each) => each.textContent?.trim());
    const until = (check: () => void) =>
      vi.waitFor(() => {
        fixture.detectChanges();
        check();
      });
    const write = (text: string) => {
      (element.querySelector('.case-hint__edit') as HTMLButtonElement).click();
      fixture.detectChanges();
      (element.querySelector('textarea') as HTMLTextAreaElement).value = text;
      (element.querySelector('.case-hint__action--main') as HTMLButtonElement).click();
    };

    return { store, element, lines, until, write };
  }

  it('shows the algorithm move by move, and the stickers to look for', async () => {
    const { element, lines, until } = await render('pll/t');

    await until(() =>
      expect(lines()).toEqual([
        'Headlights on the left',
        'Block of two in front',
        'Block of two at the back',
      ]),
    );
    expect(element.querySelectorAll('.algorithm-player__move')).toHaveLength(14);
    expect(element.querySelector('.case-page__place')?.textContent).toBe('16 / 21');
  });

  it("keeps the user's words, and gives the first text back once emptied", async () => {
    const { store, lines, until, write } = await render('pll/f');
    await until(() => expect(lines()).toEqual(['Bar of three on the left']));

    write('  The red wall ');
    await until(() => expect(lines()).toEqual(['The red wall']));
    expect(await (await store).all('caseNotes')).toEqual([
      expect.objectContaining({ id: 'pll/f', text: 'The red wall', deletedAt: null }),
    ]);

    write('');
    await until(() => expect(lines()).toEqual(['Bar of three on the left']));
  });
});
