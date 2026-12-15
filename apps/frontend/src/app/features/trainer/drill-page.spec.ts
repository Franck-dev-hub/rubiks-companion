import 'fake-indexeddb/auto';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LOCAL_STORE, LocalStore, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { DrillPage } from './drill-page';
import { SETUP_GENERATOR } from './drills.service';

describe('DrillPage', () => {
  let store: Promise<LocalStore>;

  async function render(set: string, caseId?: string) {
    store = openLocalStore(`drill-${Math.random()}`);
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
    const element = fixture.nativeElement as HTMLElement;
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);
    const space = (timeStamp: number) => {
      const event = new KeyboardEvent('keydown', { code: 'Space', cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      document.dispatchEvent(event);
      fixture.detectChanges();
    };

    return { fixture, element, space };
  }

  it('times recognition and execution apart, then saves the drill', async () => {
    const { fixture, element, space } = await render('pll-2look');

    expect(element.querySelector('.drill__setup')?.textContent).toBe("R U R' U'");
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('1 / 6');

    space(1_000);
    space(1_800);
    space(4_300);

    expect(
      [...element.querySelectorAll('.drill__times dd')].map((each) => each.textContent),
    ).toEqual(['0.80', '2.50', '3.30', '-']);
    (element.querySelector('.drill__primary') as HTMLButtonElement).click();
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);

    const drills = await (await store).all('drills');
    expect(drills).toEqual([
      expect.objectContaining({
        caseId: 'pll/t',
        setId: 'pll-2look',
        recognitionMs: 800,
        executionMs: 2500,
        failed: false,
      }),
    ]);
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('2 / 6');
  });

  it('counts a wrong case as failed and brings it back at the end', async () => {
    const { fixture, element, space } = await render('pll-2look');
    space(1_000);
    space(1_500);
    space(2_000);
    (element.querySelector('.drill__secondary') as HTMLButtonElement).click();
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);

    expect((await (await store).all('drills'))[0].failed).toBe(true);
    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('2 / 7');
  });

  it('drills one case again and again from its tile', async () => {
    const { fixture, element, space } = await render('pll', 'pll/y');
    space(1_000);
    space(1_500);
    space(2_000);
    (element.querySelector('.drill__primary') as HTMLButtonElement).click();
    await settle(fixture, () => element.querySelector('.drill__setup') !== null);

    expect(element.querySelector('.drill__progress')?.textContent?.trim()).toBe('1 drill');
    space(3_000);
    space(3_500);
    space(4_000);
    expect(element.querySelector('.drill__heading')?.textContent?.trim()).toBe('Y-perm');
  });
});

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
