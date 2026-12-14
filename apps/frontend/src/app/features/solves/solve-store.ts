import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { Solve } from './solve';

const DATABASE_NAME = 'rubiks-companion';
// Bump on each schema change, with its upgrade step in openSolveStore.
const DATABASE_VERSION = 1;

interface CompanionDatabase extends DBSchema {
  solves: { key: string; value: Solve };
}

export class SolveStore {
  constructor(private readonly database: IDBPDatabase<CompanionDatabase>) {}

  async put(solve: Solve): Promise<void> {
    await this.database.put('solves', solve);
  }

  async get(id: string): Promise<Solve | undefined> {
    return this.database.get('solves', id);
  }

  // Tombstones included: the caller decides what to show.
  async all(): Promise<Solve[]> {
    return this.database.getAll('solves');
  }

  close(): void {
    this.database.close();
  }
}

export async function openSolveStore(name = DATABASE_NAME): Promise<SolveStore> {
  const database = await openDB<CompanionDatabase>(name, DATABASE_VERSION, {
    upgrade(upgrading, oldVersion) {
      if (oldVersion < 1) {
        upgrading.createObjectStore('solves', { keyPath: 'id' });
      }
    },
  });

  return new SolveStore(database);
}
