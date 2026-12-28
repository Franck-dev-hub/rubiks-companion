import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { openLocalStore } from './local-store';

describe('openLocalStore', () => {
  const name = () => `local-${crypto.getRandomValues(new Uint32Array(1))[0]}`;

  it('attaches version 1 solves to a default 3x3x3 cube and session', async () => {
    const databaseName = name();
    const v1 = await openDB(databaseName, 1, {
      upgrade: (database) => database.createObjectStore('solves', { keyPath: 'id' }),
    });
    await v1.put('solves', { id: 'a', sessionId: 'default', scramble: 'R U', timeMs: 12_340 });
    await v1.put('solves', { id: 'b', sessionId: 'default', scramble: "F2 D'", timeMs: 9_870 });
    v1.close();

    const store = await openLocalStore(databaseName);
    const [cubes, sessions, solves] = await Promise.all([
      store.all('cubes'),
      store.all('sessions'),
      store.all('solves'),
    ]);
    store.close();

    expect(cubes).toEqual([expect.objectContaining({ puzzle: '333', name: null })]);
    expect(sessions).toEqual([expect.objectContaining({ cubeId: cubes[0].id, event: '333' })]);
    expect(solves).toHaveLength(2);
    for (const solve of solves) {
      expect(solve).toMatchObject({ cubeId: cubes[0].id, event: '333', sessionId: sessions[0].id });
    }
    expect(solves.map((solve) => solve.scramble)).toEqual(
      expect.arrayContaining([
        { moves: 'R U', source: 'generated' },
        { moves: "F2 D'", source: 'generated' },
      ]),
    );
  });

  it('creates nothing for a version 1 database without solves', async () => {
    const databaseName = name();
    const v1 = await openDB(databaseName, 1, {
      upgrade: (database) => database.createObjectStore('solves', { keyPath: 'id' }),
    });
    v1.close();

    const store = await openLocalStore(databaseName);
    const cubes = await store.all('cubes');
    store.close();

    expect(cubes).toEqual([]);
  });

  it('keeps the solves, cubes and sessions of a version 2 database, and adds the trainer stores', async () => {
    const databaseName = name();
    const v2 = await openDB(databaseName, 2, {
      upgrade: (database) => {
        for (const store of ['solves', 'cubes', 'sessions']) {
          database.createObjectStore(store, { keyPath: 'id' });
        }
      },
    });
    await v2.put('solves', { id: 's', cubeId: 'c', sessionId: 'n', timeMs: 9_870 });
    await v2.put('cubes', { id: 'c', puzzle: '333' });
    await v2.put('sessions', { id: 'n', cubeId: 'c' });
    v2.close();

    const store = await openLocalStore(databaseName);
    const [solves, cubes, sessions, drills, notes, states] = await Promise.all([
      store.all('solves'),
      store.all('cubes'),
      store.all('sessions'),
      store.all('drills'),
      store.all('caseNotes'),
      store.all('caseStates'),
    ]);
    store.close();

    expect(
      [solves, cubes, sessions, drills, notes, states].map((records) => records.length),
    ).toEqual([1, 1, 1, 0, 0, 0]);
  });
});
