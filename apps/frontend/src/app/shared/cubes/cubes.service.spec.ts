import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, LocalStore, openLocalStore } from '../../core/local-store';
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
    expect(reloaded.sessionsOf(cube.id, '333oh')).toHaveLength(1);
  });
});
