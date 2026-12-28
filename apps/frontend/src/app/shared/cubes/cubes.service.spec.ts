import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { NOW } from '../../core/clock';
import {
  LOCAL_STORE,
  LocalStore,
  defaultCubeAndSession,
  openLocalStore,
} from '../../core/local-store';
import { Cube } from './cube';
import { CubesService } from './cubes.service';

describe('CubesService', () => {
  let databaseName: string;

  async function createService(): Promise<CubesService> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCAL_STORE, useValue: openLocalStore(databaseName) },
        { provide: NOW, useValue: () => 1_000 },
      ],
    });
    const service = TestBed.inject(CubesService);
    await service.load();

    return service;
  }

  beforeEach(() => {
    localStorage.clear();
    databaseName = `cubes-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
  });

  it('creates a 3x3x3 cube and session on first use, once', async () => {
    await createService();
    const service = await createService();

    expect(service.cubes()).toEqual([
      expect.objectContaining({ puzzle: '333', name: null, colours: null, icon: null }),
    ]);
    expect(service.event()?.id).toBe('333');
  });

  it('keeps its session when the app closes during the first load', async () => {
    const store = await openLocalStore(databaseName);
    const selections: (string | null)[] = [];
    // The browser may run the effects between any two reads or writes.
    const flush = async <T>(work: Promise<T>): Promise<T> => {
      const result = await work;
      TestBed.tick();
      selections.push(localStorage.getItem('rubiks-companion.session'));

      return result;
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOCAL_STORE,
          useValue: Promise.resolve({
            all: (name: 'cubes') => flush(store.all(name)),
            put: (name: 'cubes', value: Cube) => flush(store.put(name, value)),
          } as unknown as LocalStore),
        },
        { provide: NOW, useValue: () => 1_000 },
      ],
    });
    const service = TestBed.inject(CubesService);

    await service.load();
    TestBed.tick();
    await service.load();

    const [cube] = service.cubes();
    expect(selections).not.toContain(cube.id);
    expect(service.session()?.cubeId).toBe(cube.id);
  });

  it('selects the main session of a new cube', async () => {
    const service = await createService();

    const cube = await service.addCube('QiYi pyraminx', 'pyram', false);

    expect(service.cube()?.id).toBe(cube.id);
    expect(service.event()?.id).toBe('pyram');
  });

  it('remembers the selected session', async () => {
    const service = await createService();
    const cube = await service.addCube('MoYu RS3M', '333', false);
    const oneHanded = await service.addSession(cube.id, '333oh', 'OH', 'orange');
    service.select(oneHanded.id);
    TestBed.tick();

    const reloaded = await createService();

    expect(reloaded.session()?.id).toBe(oneHanded.id);
    expect(reloaded.sessionsOf(cube.id, '333oh').map((each) => each.name)).toEqual([null, 'OH']);
  });

  it('comes back on the session last used on a cube, and on each of its events', async () => {
    const service = await createService();
    const first = service.session()!;
    const qiyi = await service.addCube('QiYi', 'pyram', false);
    const training = await service.addSession(qiyi.id, 'pyram', 'Training', 'green');
    const blind = service.sessionsOf(qiyi.id, 'pyrambf')[0];
    service.select(training.id);
    service.select(blind.id);
    service.select(first.id);

    service.selectCube(qiyi.id);
    expect(service.session()?.id).toBe(blind.id);

    service.selectEvent(qiyi.id, 'pyram');
    expect(service.session()?.id).toBe(training.id);
  });

  it('gives a new cube a default session on each event, each in its colour', async () => {
    const service = await createService();

    const cube = await service.addCube('MoYu RS3M', '333', false);

    expect(
      service
        .sessions()
        .filter((session) => session.cubeId === cube.id)
        .map(({ event, name, colour }) => [event, name, colour]),
    ).toEqual([
      ['333', null, 'blue'],
      ['333oh', null, 'yellow'],
      ['333bf', null, 'green'],
    ]);
  });

  it('completes a cube of an older version, and keeps the session in hand', async () => {
    const store = await openLocalStore(databaseName);
    const { cube, session } = defaultCubeAndSession(500);
    await store.put('cubes', cube);
    await store.put('sessions', { ...session, name: 'CFOP' });
    localStorage.setItem('rubiks-companion.session', session.id);

    const service = await createService();

    expect(service.session()?.id).toBe(session.id);
    expect(service.sessions().map(({ event, name }) => [event, name])).toEqual([
      ['333', 'CFOP'],
      ['333oh', null],
      ['333bf', null],
    ]);
  });
});
