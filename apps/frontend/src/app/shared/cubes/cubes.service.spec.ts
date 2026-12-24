import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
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
