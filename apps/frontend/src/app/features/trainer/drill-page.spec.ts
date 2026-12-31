import 'fake-indexeddb/auto';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Drill } from '../../core/drill';
import { LOCAL_STORE, LocalStore, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { DrillPage } from './drill-page';
import { SETUP_GENERATOR } from '../../shared/training/drills.service';

describe('DrillPage', () => {
  let store: Promise<LocalStore>;

  beforeEach(() => localStorage.clear());

  async function render(set: string, caseId?: string, drilled: string[] = [], cases?: string) {
    store = openLocalStore(`drill-${Math.random()}`);
    await (await store).putAll('drills', drilled.map(dueDrill));
    TestBed.configureTestingModule({
      imports: [DrillPage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: store },
        { provide: SETUP_GENERATOR, useValue: async () => "R U R' U'" },
      ],
    });
    const fixture = TestBed.createComponent(DrillPage);
    (fixture.componentRef as ComponentRef<DrillPage>).setInput('set', set);
    if (caseId !== undefined) {
      (fixture.componentRef as ComponentRef<DrillPage>).setInput('caseId', caseId);
    }
    if (cases !== undefined) {
      (fixture.componentRef as ComponentRef<DrillPage>).setInput('cases', cases);
    }
    const element = fixture.nativeElement as HTMLElement;
    await settle(
      fixture,
      () => element.querySelector('.drill__setup, .case-card, .session-end') !== null,
    );
    const space = (timeStamp: number) => {
      const event = new KeyboardEvent('keydown', { code: 'Space', cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      document.dispatchEvent(event);
      fixture.detectChanges();
    };

    const key = async (name: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: name }));
      await settle(fixture, () => element.querySelector('.drill__result') === null);
    };

    return { fixture, element, space, key };
  }

  it('shows a new case before its first drill, and holds three new ones', async () => {
    const { fixture, element, space } = await render('pll-2look');

    expect(element.querySelector('.case-card__name')?.textContent).toBe('T-perm');
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('1 / 3');

    space(500);
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);
    expect(element.querySelector('.drill__setup')?.textContent).toBe("R U R' U'");
  });

  it('goes to the next case with Space, and fails one with R', async () => {
    const { fixture, element, space, key } = await render('pll', undefined, ['pll/t', 'pll/y']);
    space(1_000);
    space(1_500);
    space(2_000);
    space(2_500);
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('2 / 5');

    space(3_000);
    space(3_500);
    space(4_000);
    await key('r');
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);
    const drills = await (await store).all('drills');
    expect(drills.map((drill) => drill.failed).sort()).toEqual([false, false, false, true]);
  });

  it('times recognition and execution apart, then saves the drill', async () => {
    const { fixture, element, space } = await render('pll-2look', undefined, ['pll/t']);

    expect(element.querySelector('.drill__setup')?.textContent).toBe("R U R' U'");
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('1 / 4');

    space(1_000);
    space(1_800);
    space(4_300);

    expect(
      [...element.querySelectorAll('.drill__times dd')].map((each) => each.textContent?.trim()),
    ).toEqual(['0.80', '2.50', '3.30']);
    (element.querySelector('.drill__primary') as HTMLButtonElement).click();
    await settle(fixture, () => element.querySelector('.case-card') !== null);

    const drills = await (await store).all('drills');
    expect(drills).toEqual([
      expect.objectContaining({ id: '0-pll/t' }),
      expect.objectContaining({
        caseId: 'pll/t',
        setId: 'pll-2look',
        recognitionMs: 800,
        executionMs: 2500,
        failed: false,
      }),
    ]);
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('2 / 4');
  });

  it('counts a wrong case as failed and brings it back at the end', async () => {
    const { fixture, element, space } = await render('pll-2look', undefined, ['pll/t']);
    space(1_000);
    space(1_500);
    space(2_000);
    (element.querySelector('.drill__secondary') as HTMLButtonElement).click();
    await settle(fixture, () => element.querySelector('.case-card') !== null);

    const drills = await (await store).all('drills');
    expect(drills.map((drill) => drill.failed)).toEqual([false, true]);
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('2 / 5');
  });

  it('ends on what was passed, what was not, and the way to go on', async () => {
    const { fixture, element, space, key } = await render('due', undefined, ['pll/t', 'pll/y']);
    const texts = (selector: string) =>
      [...element.querySelectorAll(selector)].map((each) => each.textContent?.trim());
    const setup = () => settle(fixture, () => element.querySelector('.drill__setup') !== null);
    // Two seconds, one less than the last time.
    space(1_000);
    space(1_500);
    space(3_000);
    space(3_100);
    await setup();
    // Failed, then right when it comes back: it is still to work on.
    space(4_000);
    space(4_500);
    space(5_000);
    await key('r');
    await setup();
    space(6_000);
    space(6_500);
    space(7_000);
    space(7_100);
    await settle(fixture, () => element.querySelector('.session-end') !== null);

    expect(texts('.session-end__value')).toEqual(['1', '1', '2.00']);
    expect(texts('.session-end__change')).toEqual(['1.00 faster than last time']);
    expect(texts('.session-end__case')).toEqual(['Y-perm']);

    // Every case met was seen: they come back.
    expect(element.querySelector('.session-end__more')?.textContent).toContain('2 more');
    space(8_000);
    await setup();
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('4 / 5');
  });

  it('drills only the cases named in the address, each once', async () => {
    const { element } = await render('pll', undefined, [], 'pll/t,pll/y,pll/t,pll/unknown');

    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('1 / 2');
  });

  it('saves the drill when the timer stops, before any button', async () => {
    const { element, space } = await render('pll-2look', undefined, ['pll/t']);
    space(1_000);
    space(1_500);
    space(2_000);
    let drills: Drill[] = [];
    for (let tries = 0; tries < 50 && drills.length < 2; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      drills = await (await store).all('drills');
    }

    expect(drills[1]).toEqual(expect.objectContaining({ caseId: 'pll/t', failed: false }));
    expect(element.querySelector('.drill__verdict')?.textContent?.trim()).toBe('Passed');
  });

  it('drills one case again and again from its page', async () => {
    const { fixture, element, space } = await render('pll', 'pll/y');
    const count = () => element.querySelector('.drill__progress')?.textContent?.trim();
    space(1_000);
    space(1_500);
    space(2_000);
    expect(count()).toBe('1 drill');
    (element.querySelector('.drill__primary') as HTMLButtonElement).click();
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);

    expect(count()).toBe('1 drill');
    space(3_000);
    space(3_500);
    space(4_000);
    expect(element.querySelector('.drill__heading')?.textContent?.trim()).toBe('Y-perm');
    expect(count()).toBe('2 drills');
  });
});

// Drilled long ago: due today.
function dueDrill(caseId: string): Drill {
  return {
    // Sorts before the ids of today's drills.
    id: `0-${caseId}`,
    caseId,
    setId: 'pll',
    recognitionMs: 1_000,
    executionMs: 2_000,
    failed: false,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  };
}

// IndexedDB answers outside Angular's knowledge: wait for the page to show what it loaded.
async function settle(fixture: ComponentFixture<unknown>, ready: () => boolean): Promise<void> {
  for (let tries = 0; tries < 50; tries += 1) {
    fixture.detectChanges();
    if (ready()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
