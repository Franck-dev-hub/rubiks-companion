import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import { LOCAL_STORE, openLocalStore } from '../../../core/local-store';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { DEMO_PREFIX } from './demo-data';
import { DemoDataService, isTestStage } from './demo-data.service';
import { DemoSection } from './demo-section';

describe('DemoSection', () => {
  function setUp() {
    localStorage.clear();
    const store = openLocalStore(`demo-${Math.random()}`);
    TestBed.configureTestingModule({
      imports: [DemoSection, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: store },
      ],
    });

    return { store, demo: TestBed.inject(DemoDataService) };
  }

  it('offers the five profiles', () => {
    setUp();
    const fixture = TestBed.createComponent(DemoSection);
    fixture.detectChanges();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.demo-section__profiles button',
    );

    expect([...buttons].map((each) => each.textContent?.trim())).toEqual([
      'Occasional',
      'Casual',
      'Regular',
      'Pro',
      '0 to hero',
    ]);
  });

  it('loads one profile at a time, and removes it without touching the rest', async () => {
    const { store, demo } = setUp();
    const solves = TestBed.inject(SolvesService);
    const cubes = TestBed.inject(CubesService);
    await solves.load();
    const own = await solves.add({
      scramble: null,
      timeMs: 30_000,
      penalty: 'none',
      source: 'manual',
    });

    await demo.load('casual', 'Demo');
    expect(cubes.cube()?.name).toBe('Demo');
    expect(solves.solves()).toHaveLength(420);
    await demo.load('occasional', 'Demo');
    expect(solves.solves()).toHaveLength(60);
    expect(demo.loaded()).toBe(true);

    await demo.remove();
    expect(demo.loaded()).toBe(false);
    expect((await (await store).all('solves')).map(({ id }) => id)).toEqual([own!.id]);
    expect(await (await store).all('drills')).toEqual([]);
    const left = await (await store).all('sessions');
    expect(left.some(({ cubeId }) => cubeId.startsWith(DEMO_PREFIX))).toBe(false);
  });

  it('stays out of prod, even when the version cannot be read', () => {
    expect(isTestStage(true, 'dev')).toBe(true);
    expect(isTestStage(false, 'v1.2.0-rc.3')).toBe(true);
    expect(isTestStage(false, 'v1.2.0')).toBe(false);
    expect(isTestStage(false, 'dev')).toBe(false);
  });
});
