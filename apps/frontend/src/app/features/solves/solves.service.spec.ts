import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { SolveStore, openSolveStore } from './solve-store';
import { NOW, NewSolve, SOLVE_STORE, SolvesService } from './solves.service';

const newSolve = (timeMs: number): NewSolve => ({
  scramble: "R U R' U'",
  timeMs,
  penalty: 'none',
  source: 'manual',
});

describe('SolvesService', () => {
  let store: SolveStore;
  let clock: number;
  let databaseName: string;

  function createService(): SolvesService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: SOLVE_STORE, useValue: openSolveStore(databaseName) },
        { provide: NOW, useValue: () => clock },
      ],
    });

    return TestBed.inject(SolvesService);
  }

  beforeEach(async () => {
    clock = 1_000;
    databaseName = `test-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
    store = await openSolveStore(databaseName);
  });

  afterEach(() => store.close());

  it('stores a solve that a new service finds again', async () => {
    const added = await createService().add(newSolve(12_340));

    const reloaded = createService();
    await reloaded.load();

    expect(reloaded.solves()).toEqual([added]);
  });

  it('gives each solve a UUIDv7', async () => {
    const solve = await createService().add(newSolve(12_340));

    expect(solve.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('lists the newest solve first and computes the stats', async () => {
    const service = createService();
    for (const timeMs of [10_000, 11_000, 12_000, 13_000, 14_000]) {
      clock += 1;
      await service.add(newSolve(timeMs));
    }

    expect(service.solves()[0].timeMs).toBe(14_000);
    expect(service.best()).toBe(1000);
    expect(service.averageOf5()).toBe(1200);
    expect(service.averageOf12()).toBeNull();
  });

  it('records a penalty with its update time', async () => {
    const service = createService();
    const solve = await service.add(newSolve(12_340));

    clock = 2_000;
    await service.setPenalty(solve.id, '+2');

    expect(await store.get(solve.id)).toMatchObject({ penalty: '+2', updatedAt: 2_000 });
  });

  it('keeps a deleted solve as a tombstone, hidden from the list', async () => {
    const service = createService();
    const solve = await service.add(newSolve(12_340));

    clock = 3_000;
    await service.remove(solve.id);

    expect(service.solves()).toEqual([]);
    expect(await store.get(solve.id)).toMatchObject({ deletedAt: 3_000, updatedAt: 3_000 });
  });
});
