import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, LocalStore, openLocalStore } from '../../core/local-store';
import { CubesService } from '../cubes/cubes.service';
import { Solve } from './solve';
import { NewSolve, SolvesService } from './solves.service';

const newSolve = (timeMs: number, penalty: Solve['penalty'] = 'none'): NewSolve => ({
  scramble: { moves: "R U R' U'", source: 'generated' },
  timeMs,
  penalty,
  source: 'manual',
});

describe('SolvesService', () => {
  let store: LocalStore;
  let clock: number;
  let databaseName: string;

  async function createService(): Promise<SolvesService> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCAL_STORE, useValue: openLocalStore(databaseName) },
        { provide: NOW, useValue: () => clock },
      ],
    });
    const service = TestBed.inject(SolvesService);
    await service.load();

    return service;
  }

  const stored = async (id: string) => (await store.all('solves')).find((solve) => solve.id === id);

  beforeEach(async () => {
    localStorage.clear();
    clock = 1_000;
    databaseName = `test-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
    store = await openLocalStore(databaseName);
  });

  afterEach(() => store.close());

  it('stores a solve that a new service finds again', async () => {
    const added = await (await createService()).add(newSolve(12_340));

    const reloaded = await createService();

    expect(reloaded.solves()).toEqual([added]);
  });

  it('records the solve in the selected session, with its cube and event', async () => {
    const service = await createService();
    const session = TestBed.inject(CubesService).session();

    const solve = await service.add(newSolve(12_340));

    expect(solve).toMatchObject({ sessionId: session?.id, cubeId: session?.cubeId, event: '333' });
    expect(solve?.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('lists the newest solve first and computes the stats', async () => {
    const service = await createService();
    for (const timeMs of [10_000, 11_000, 12_000, 13_000, 14_000]) {
      clock += 1;
      await service.add(newSolve(timeMs));
    }

    expect(service.solves()[0].timeMs).toBe(14_000);
    expect(service.best()).toBe(1000);
    expect(service.rankingAverage()).toEqual({ kind: 'ao5', value: 1200 });
    expect(service.averageOf12()).toBeNull();
  });

  it('ranks a 6x6x6 session on its mean of 3', async () => {
    const service = await createService();
    const cubes = TestBed.inject(CubesService);
    await cubes.addCube('Big cube', '666', false);
    for (const timeMs of [90_000, 100_000, 110_000]) {
      clock += 1;
      await service.add(newSolve(timeMs));
    }

    expect(service.rankingAverage()).toEqual({ kind: 'mo3', value: 10_000 });
  });

  it('shows only the solves of the selected session', async () => {
    const service = await createService();
    const cubes = TestBed.inject(CubesService);
    const first = await service.add(newSolve(12_000));
    await cubes.addCube('Pyra', 'pyram', false);

    await service.add(newSolve(4_000));

    expect(service.solves().map((solve) => solve.timeMs)).toEqual([4_000]);
    cubes.select(first?.sessionId as string);
    expect(service.solves().map((solve) => solve.timeMs)).toEqual([12_000]);
  });

  it('moves a solve to another session of the same cube and event only', async () => {
    const service = await createService();
    const cubes = TestBed.inject(CubesService);
    const solve = (await service.add(newSolve(12_000))) as Solve;
    const training = await cubes.addSession(solve.cubeId, '333', 'Training', 'green');
    const oneHanded = await cubes.addSession(solve.cubeId, '333oh', 'OH', 'orange');

    expect(await service.moveTo(solve.id, oneHanded.id)).toBe(false);
    expect(await service.moveTo(solve.id, training.id)).toBe(true);
    expect(await stored(solve.id)).toMatchObject({ sessionId: training.id, cubeId: solve.cubeId });
  });

  it('records a penalty with its update time', async () => {
    const service = await createService();
    const solve = (await service.add(newSolve(12_340))) as Solve;

    clock = 2_000;
    await service.setPenalty(solve.id, '+2');

    expect(await stored(solve.id)).toMatchObject({ penalty: '+2', updatedAt: 2_000 });
  });

  it('keeps a deleted solve as a tombstone, hidden from the list', async () => {
    const service = await createService();
    const solve = (await service.add(newSolve(12_340))) as Solve;

    clock = 3_000;
    await service.remove(solve.id);

    expect(service.solves()).toEqual([]);
    expect(await stored(solve.id)).toMatchObject({ deletedAt: 3_000, updatedAt: 3_000 });
  });

  it('restores a deleted solve, with a new update time for the sync', async () => {
    const service = await createService();
    const solve = (await service.add(newSolve(12_340))) as Solve;
    await service.remove(solve.id);

    clock = 4_000;
    await service.restore(solve.id);

    expect(service.solves().map((restored) => restored.id)).toEqual([solve.id]);
    expect(await stored(solve.id)).toMatchObject({ deletedAt: null, updatedAt: 4_000 });
  });

  it('counts the live solves of each session', async () => {
    const service = await createService();
    const first = (await service.add(newSolve(12_000))) as Solve;
    const second = (await service.add(newSolve(13_000))) as Solve;
    await service.remove(second.id);

    expect(service.counts().get(first.sessionId)).toBe(1);
  });

  it('reads the method of a solve from its session, then from the user', async () => {
    localStorage.setItem('solving-method', 'cfop');
    const service = await createService();
    const cubes = TestBed.inject(CubesService);
    const solve = (await service.add(newSolve(12_340)))!;
    expect(service.methodOf(solve)).toBe('cfop');

    await cubes.editSession(solve.sessionId, { name: null, method: 'roux' });

    expect(service.methodOf(solve)).toBe('roux');
    expect(cubes.session()?.method).toBe('roux');
  });
});
