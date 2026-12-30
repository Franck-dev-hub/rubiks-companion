import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { NOW } from '../../../core/clock';
import { LOCAL_STORE, defaultCubeAndSession, openLocalStore } from '../../../core/local-store';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { Solve } from '../../../shared/solves/solve';
import { SolvesService } from '../../../shared/solves/solves.service';
import { demoData } from '../demo/demo-data';
import { readBackup, writeBackup } from './backup';
import { BackupService } from './backup.service';

const TODAY = 10_000;

function device() {
  TestBed.resetTestingModule();
  const store = openLocalStore(`backup-${Math.random()}`);
  TestBed.configureTestingModule({
    providers: [
      { provide: LOCAL_STORE, useValue: store },
      { provide: NOW, useValue: () => TODAY },
    ],
  });

  return { store, backup: TestBed.inject(BackupService) };
}

const mine = defaultCubeAndSession(1_000);
const cube = { ...mine.cube, name: 'GAN 12' };
const solve: Solve = {
  id: 'solve-1',
  cubeId: cube.id,
  event: '333',
  sessionId: mine.session.id,
  scramble: { moves: "R U R'", source: 'generated' },
  timeMs: 12_340,
  penalty: 'none',
  source: 'manual',
  moves: null,
  createdAt: 2_000,
  updatedAt: 2_000,
  deletedAt: null,
};
const empty = { cubes: [], sessions: [], solves: [], drills: [], caseNotes: [], caseStates: [] };
const file = writeBackup(
  { ...empty, cubes: [cube], sessions: [mine.session], solves: [solve] },
  3_000,
);

describe('backup', () => {
  beforeEach(() => localStorage.clear());

  it('keeps typed times and the method of a session', () => {
    const typed: Solve = { ...solve, source: 'typed' };
    const roux = { ...mine.session, method: 'roux' as const };
    const saved = { ...empty, cubes: [cube], sessions: [roux], solves: [typed] };

    expect(readBackup(writeBackup(saved, 3_000))).toMatchObject({
      sessions: [roux],
      solves: [typed],
    });
  });

  it('keeps the timed moves of a smart cube solve (CA12)', () => {
    const timed: Solve = {
      ...solve,
      source: 'smart-cube',
      moves: [
        { move: 'D', atMs: 0 },
        { move: "R'", atMs: 12_340 },
      ],
    };
    const saved = { ...empty, cubes: [cube], sessions: [mine.session], solves: [timed] };

    expect(readBackup(writeBackup(saved, 3_000))?.solves).toEqual([timed]);
  });

  it('brings everything to a new device, in place of its unused cube', async () => {
    const { backup } = device();
    await TestBed.inject(SolvesService).load();

    expect(await backup.restore(file)).toBe(1);
    expect(
      TestBed.inject(CubesService)
        .cubes()
        .map((each) => each.name),
    ).toEqual(['GAN 12']);
    expect((await backup.content()).solves).toEqual([solve]);
    // A second time changes nothing.
    expect(await backup.restore(file)).toBe(0);
  });

  it('keeps the newest copy, and brings back what was deleted since', async () => {
    const { store, backup } = device();
    const later = { ...solve, penalty: '+2' as const, updatedAt: 4_000 };
    await (await store).put('cubes', { ...cube, deletedAt: 5_000, updatedAt: 5_000 });
    await (await store).put('solves', later);

    expect(await backup.restore(file)).toBe(0);
    expect((await (await store).all('solves'))[0]).toEqual(later);
    expect(await (await store).all('cubes')).toContainEqual({ ...cube, updatedAt: TODAY });
  });

  it('leaves the demo data and the deleted records out', async () => {
    const { store, backup } = device();
    const demo = demoData('casual', 'Demo', TODAY);
    await (await store).putAll('cubes', [cube, ...demo.cubes]);
    await (await store).putAll('solves', [{ ...solve, deletedAt: 3_000 }, ...demo.solves]);

    expect(await backup.content()).toEqual({ ...empty, cubes: [cube] });
  });

  it.each([
    ['not JSON', 'solves'],
    ['a csTimer export', '{"session1":[]}'],
    ['a newer version', file.replace('"version":1', '"version":2')],
    ['a missing list', file.replace('"drills":[],', '')],
    ['a wrong time', file.replace('12340', '"fast"')],
    ['an unknown event', file.replaceAll('"event":"333"', '"event":"9x9"')],
    ['moves without their time', file.replace('"moves":null', '"moves":["R"]')],
    ['a move with a wrong time', file.replace('"moves":null', '"moves":[{"move":"R","atMs":"0"}]')],
  ])('refuses %s', (_, content) => {
    expect(readBackup(file)).not.toBeNull();
    expect(readBackup(content)).toBeNull();
  });
});
