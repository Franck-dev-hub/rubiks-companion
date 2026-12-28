import { InjectionToken } from '@angular/core';
import { DBSchema, IDBPDatabase, IDBPTransaction, StoreNames, openDB } from 'idb';
import { v7 as uuidv7 } from 'uuid';
import { Cube, Session } from '../shared/cubes/cube';
import { Solve } from '../shared/solves/solve';
import { CaseNote } from './case-note';
import { CaseState } from './case-state';
import { Drill } from './drill';

const DATABASE_NAME = 'rubiks-companion';
// Bump on each schema change, with its upgrade step in openLocalStore.
const DATABASE_VERSION = 5;

export interface CompanionDatabase extends DBSchema {
  solves: { key: string; value: Solve };
  cubes: { key: string; value: Cube };
  sessions: { key: string; value: Session };
  drills: { key: string; value: Drill };
  caseNotes: { key: string; value: CaseNote };
  caseStates: { key: string; value: CaseState };
}

export interface Records {
  solves: Solve;
  cubes: Cube;
  sessions: Session;
  drills: Drill;
  caseNotes: CaseNote;
  caseStates: CaseState;
}

// The device's copy of the user's data, tombstones included: callers decide what to show.
export class LocalStore {
  constructor(private readonly database: IDBPDatabase<CompanionDatabase>) {}

  async put<S extends keyof Records>(store: S, value: Records[S]): Promise<void> {
    await this.database.put(store, value as never);
  }

  // In one transaction: an import of thousands of records stays quick, and lands whole or not at all.
  async putAll<S extends keyof Records>(store: S, values: Records[S][]): Promise<void> {
    const transaction = this.database.transaction(store, 'readwrite');
    await Promise.all([
      ...values.map((value) => transaction.store.put(value as never)),
      transaction.done,
    ]);
  }

  async all<S extends keyof Records>(store: S): Promise<Records[S][]> {
    return (await this.database.getAll(store)) as Records[S][];
  }

  // A real delete, with no tombstone: for data that was never the user's.
  async deleteWhere<S extends keyof Records>(
    store: S,
    match: (value: Records[S]) => boolean,
  ): Promise<void> {
    const transaction = this.database.transaction(store, 'readwrite');
    const values = (await transaction.store.getAll()) as Records[S][];
    await Promise.all([
      ...values.filter(match).map(({ id }) => transaction.store.delete(id)),
      transaction.done,
    ]);
  }

  close(): void {
    this.database.close();
  }
}

// The cube and session the app creates, so the timer works before the user sets anything up.
export function defaultCubeAndSession(now: number): { cube: Cube; session: Session } {
  const cube: Cube = {
    id: uuidv7(),
    name: null,
    puzzle: '333',
    smart: false,
    colours: null,
    icon: null,
    order: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  const session: Session = {
    id: uuidv7(),
    cubeId: cube.id,
    event: '333',
    name: null,
    colour: 'blue',
    order: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  return { cube, session };
}

export async function openLocalStore(name = DATABASE_NAME): Promise<LocalStore> {
  const database = await openDB<CompanionDatabase>(name, DATABASE_VERSION, {
    async upgrade(upgrading, oldVersion, _newVersion, transaction) {
      if (oldVersion < 1) {
        upgrading.createObjectStore('solves', { keyPath: 'id' });
      }
      if (oldVersion < 2) {
        upgrading.createObjectStore('cubes', { keyPath: 'id' });
        upgrading.createObjectStore('sessions', { keyPath: 'id' });
        await attachSolvesToDefaultSession(transaction);
      }
      if (oldVersion < 3) {
        upgrading.createObjectStore('drills', { keyPath: 'id' });
      }
      if (oldVersion < 4) {
        upgrading.createObjectStore('caseNotes', { keyPath: 'id' });
      }
      if (oldVersion < 5) {
        upgrading.createObjectStore('caseStates', { keyPath: 'id' });
      }
    },
  });

  return new LocalStore(database);
}

// Version 1 solves had no cube and a plain generated scramble: all 3x3x3, they go to a default cube.
async function attachSolvesToDefaultSession(
  transaction: IDBPTransaction<CompanionDatabase, StoreNames<CompanionDatabase>[], 'versionchange'>,
): Promise<void> {
  const solves = transaction.objectStore('solves');
  if ((await solves.count()) === 0) {
    return;
  }

  const { cube, session } = defaultCubeAndSession(Date.now());
  await transaction.objectStore('cubes').put(cube);
  await transaction.objectStore('sessions').put(session);

  let cursor = await solves.openCursor();
  while (cursor !== null) {
    const scramble = cursor.value.scramble as unknown as string;
    await cursor.update({
      ...cursor.value,
      cubeId: cube.id,
      event: '333',
      sessionId: session.id,
      scramble: { moves: scramble, source: 'generated' },
    });
    cursor = await cursor.continue();
  }
}

export const LOCAL_STORE = new InjectionToken<Promise<LocalStore>>('LocalStore', {
  providedIn: 'root',
  factory: () => openLocalStore(),
});
