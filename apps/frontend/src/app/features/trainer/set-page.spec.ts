import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { DrillsService } from '../../shared/training/drills.service';
import { SetPage } from './set-page';

describe('SetPage', () => {
  beforeEach(() => localStorage.clear());

  async function render(set = 'pll') {
    TestBed.configureTestingModule({
      imports: [SetPage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: openLocalStore(`set-${Math.random()}`) },
      ],
    });
    const fixture = TestBed.createComponent(SetPage);
    fixture.componentRef.setInput('set', set);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const counts = () =>
      [...element.querySelectorAll('.session-plan__count')].map((each) =>
        each.getAttribute('title'),
      );
    const choose = (label: string) => {
      [...element.querySelectorAll<HTMLButtonElement>('.session-plan__size')]
        .find((each) => each.textContent?.trim() === label)!
        .click();
      fixture.detectChanges();
    };

    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    };

    return { element, counts, choose, settle };
  }

  it('counts what the session holds, and remembers how many new cases', async () => {
    const { counts, choose } = await render();
    expect(counts()).toEqual(['0 due', '3 new']);

    choose('All');
    expect(counts()).toEqual(['0 due', '21 new']);

    choose('5');
    TestBed.tick();
    TestBed.resetTestingModule();
    expect((await render()).counts()).toEqual(['0 due', '5 new']);
  });

  it('refuses a session without new cases until one is met', async () => {
    localStorage.setItem('trainer-new-cases', '0');
    const { element, counts, settle } = await render();
    const none = () => element.querySelector<HTMLButtonElement>('.session-plan__size')!;
    expect(none().disabled).toBe(true);
    expect(counts()).toEqual(['0 due', '3 new']);

    await TestBed.inject(DrillsService).setState(['pll/t'], 'learning');
    await settle();
    expect(none().disabled).toBe(false);
    expect(none().getAttribute('aria-pressed')).toBe('true');
  });

  it('trains the cases the filter shows', async () => {
    const { element, counts, settle } = await render();
    const pick = (index: number) => {
      element.querySelectorAll<HTMLElement>('.progress-filter__option')[index].click();
      return settle();
    };
    await pick(3);
    expect(element.querySelector('.session-plan')).toBeNull();

    await TestBed.inject(DrillsService).setState(['pll/t', 'pll/y'], 'learning');
    await settle();
    expect(counts()).toEqual(['2 in free practice']);
    expect(element.querySelector('.session-plan__start')?.getAttribute('href')).toMatch(
      /\/trainer\/pll\/drill\?filter=learning$/,
    );
  });

  it('tells a beginner where the step comes and what to look for, whatever the method', async () => {
    const { element } = await render('lbl-yellow-edges');
    const step = element.querySelector('.set-page__step')?.textContent;

    expect(step).toContain('Step 5 of 7');
    expect(step).toContain('Turn the top until two edges match their centres.');
  });

  it('opens the page of a case from its tile', async () => {
    const { element } = await render();

    expect(element.querySelector('.set-page__tile')?.getAttribute('href')).toMatch(
      /\/trainer\/pll\/case\?caseId=pll%2Faa$/,
    );
  });

  it('marks the chosen cases by hand, then undoes it', async () => {
    const { element, settle } = await render();
    const button = (text: string) =>
      [...element.querySelectorAll('button')].find((each) =>
        each.textContent?.trim().startsWith(text),
      )!;
    const known = () => {
      button('Known').click();
      return settle();
    };
    button('Mark').click();
    await settle();
    element.querySelectorAll<HTMLElement>('.set-page__tile')[1].click();
    await settle();
    element.querySelector<HTMLElement>('.state-choice__option')!.click();
    await settle();

    await known();
    expect(element.querySelectorAll('.set-page__tile')).toHaveLength(1);
    expect(
      [...element.querySelectorAll('.progress-filter__count')].map((each) => each.textContent),
    ).toEqual(['21', '1', '0', '0', '20']);

    TestBed.inject(ToastService).toasts()[0].action!.run();
    await settle();
    expect(element.querySelectorAll('.set-page__tile')).toHaveLength(0);
  });
});
