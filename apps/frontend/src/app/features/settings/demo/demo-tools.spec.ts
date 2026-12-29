import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { EnvironmentTool } from '../../../core/environment/environment-tools';
import { LOCAL_STORE, openLocalStore } from '../../../core/local-store';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { DEMO_PREFIX } from './demo-data';
import { DemoDataService } from './demo-data.service';
import { demoTools } from './demo-tools';

describe('demoTools', () => {
  function setUp() {
    localStorage.clear();
    const store = openLocalStore(`demo-${Math.random()}`);
    TestBed.configureTestingModule({ providers: [{ provide: LOCAL_STORE, useValue: store }] });

    return { store, demo: TestBed.inject(DemoDataService) };
  }

  function tools(): readonly EnvironmentTool[] {
    return TestBed.runInInjectionContext(demoTools);
  }

  it('offers each profile and the removal, in dev and preprod only', () => {
    setUp();

    expect(tools().map(({ label }) => label)).toEqual([
      'Demo data: occasional',
      'Demo data: casual',
      'Demo data: regular',
      'Demo data: pro',
      'Demo data: 0 to hero',
      'Remove the demo data',
    ]);
    expect(tools().every(({ environments }) => `${environments}` === 'dev,preprod')).toBe(true);
  });

  it('keeps the last profile clicked in a hurry, and says when it is done', async () => {
    const { store } = setUp();
    const [occasional, casual] = tools();

    await Promise.all([casual.run(), occasional.run()]);

    expect((await (await store).all('solves')).length).toBe(60);
    expect((await (await store).all('cubes')).map(({ name }) => name)).toContain('Demo occasional');
    expect(
      TestBed.inject(ToastService)
        .toasts()
        .map(({ message }) => message),
    ).toEqual(['Demo data loaded: casual', 'Demo data loaded: occasional']);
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

    await demo.remove();
    expect(cubes.cubes().some(({ id }) => id.startsWith(DEMO_PREFIX))).toBe(false);
    expect((await (await store).all('solves')).map(({ id }) => id)).toEqual([own!.id]);
    expect(await (await store).all('drills')).toEqual([]);
    const left = await (await store).all('sessions');
    expect(left.some(({ cubeId }) => cubeId.startsWith(DEMO_PREFIX))).toBe(false);
  });
});
