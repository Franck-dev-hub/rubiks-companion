import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { LOCAL_STORE, openLocalStore } from '../../../core/local-store';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { CsTimerSession } from './cstimer';
import { CsTimerImportService } from './cstimer-import.service';

const BLUE: CsTimerSession = {
  name: 'Blue cube',
  event: '333',
  solves: [
    { timeMs: 9_870, penalty: 'none', scramble: "R U R' U'", date: 1_700_000_000_000 },
    { timeMs: 11_200, penalty: '+2', scramble: 'not a scramble', date: 1_700_000_100_000 },
  ],
};

describe('CsTimerImportService', () => {
  let cubes: CubesService;
  let solves: SolvesService;
  let importer: CsTimerImportService;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`import-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
      ],
    });
    cubes = TestBed.inject(CubesService);
    solves = TestBed.inject(SolvesService);
    importer = TestBed.inject(CsTimerImportService);
    await solves.load();
  });

  it('adds a new cube with its solves, dated as in csTimer, and keeps the cube in hand', async () => {
    const selected = cubes.cube()?.id;

    const report = await importer.run([
      { session: BLUE, event: '333', cubeId: null, cubeName: 'Blue cube', sessionId: null },
    ]);

    expect(report).toEqual({ imported: 2, duplicates: 0, unreadable: 1 });
    const cube = cubes.cubes().find((each) => each.name === 'Blue cube');
    expect(cube?.puzzle).toBe('333');
    expect(cubes.cube()?.id).toBe(selected);
    const session = cubes.sessionsOf(cube!.id, '333');
    expect(session.map((each) => each.name)).toEqual([null]);
    cubes.select(session[0].id);
    expect(
      solves.solves().map((solve) => [solve.createdAt, solve.penalty, solve.scramble?.moves]),
    ).toEqual([
      [1_700_000_100_000, '+2', undefined],
      [1_700_000_000_000, 'none', "R U R' U'"],
    ]);
  });

  it('adds nothing when the same file comes again', async () => {
    const cubeId = cubes.cube()!.id;
    await importer.run([{ session: BLUE, event: '333', cubeId, cubeName: '', sessionId: null }]);

    const again = await importer.run([
      { session: BLUE, event: '333', cubeId, cubeName: '', sessionId: null },
    ]);

    expect(again).toEqual({ imported: 0, duplicates: 2, unreadable: 1 });
  });

  it('puts two csTimer sessions in one new cube when they share its name', async () => {
    const place = { event: '333' as const, cubeId: null, sessionId: null };

    await importer.run([
      { ...place, session: BLUE, cubeName: 'GAN 12' },
      { ...place, session: { ...BLUE, name: 'PLL' }, cubeName: 'gan 12' },
    ]);

    const made = cubes.cubes().filter((each) => each.name?.toLowerCase() === 'gan 12');
    expect(made).toHaveLength(1);
    expect(cubes.sessionsOf(made[0].id, '333').map((each) => each.name)).toEqual([null, 'PLL']);
  });

  it('opens a session named after the csTimer one on a cube already there', async () => {
    const cubeId = cubes.cube()!.id;

    await importer.run([{ session: BLUE, event: '333oh', cubeId, cubeName: '', sessionId: null }]);

    expect(cubes.sessionsOf(cubeId, '333oh').map((session) => session.name)).toEqual([
      null,
      'Blue cube',
    ]);
  });
});
