import { DOCUMENT, Injectable, inject } from '@angular/core';
import { NOW } from '../../../core/clock';
import { LOCAL_STORE, LocalStore, Records } from '../../../core/local-store';
import { SolvesService } from '../../../shared/solves/solves.service';
import { DEMO_PREFIX } from '../demo/demo-data';
import { BACKUP_STORES, Backup, readBackup, toRestore, writeBackup } from './backup';

// The user's cubes, times and training as one file, until they sync between devices.
@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly solves = inject(SolvesService);
  private readonly document = inject(DOCUMENT);

  async save(): Promise<void> {
    const now = this.now();
    const content = writeBackup(await this.content(), now);
    const link = this.document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    link.download = `rubiks-companion-${new Date(now).toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async content(): Promise<Backup> {
    const store = await this.store;
    const live = async <S extends keyof Records>(name: S): Promise<Records[S][]> =>
      (await store.all(name)).filter(
        ({ id, deletedAt }) => deletedAt === null && !id.startsWith(DEMO_PREFIX),
      );
    const [cubes, sessions, solves, drills, caseNotes, caseStates] = await Promise.all([
      live('cubes'),
      live('sessions'),
      live('solves'),
      live('drills'),
      live('caseNotes'),
      live('caseStates'),
    ]);

    return { cubes, sessions, solves, drills, caseNotes, caseStates };
  }

  // Returns how many solves came in, or null when the file is no backup.
  async restore(content: string): Promise<number | null> {
    const backup = readBackup(content);
    if (backup === null) {
      return null;
    }
    const store = await this.store;
    await this.dropUnusedCube(store, backup);
    let solves = 0;
    for (const name of BACKUP_STORES) {
      const written = await this.restoreStore(store, name, backup[name]);
      solves += name === 'solves' ? written : 0;
    }
    await this.solves.load();

    return solves;
  }

  private async restoreStore<S extends keyof Records>(
    store: LocalStore,
    name: S,
    saved: Records[S][],
  ): Promise<number> {
    const changed = toRestore(saved, await store.all(name), this.now());
    await store.putAll(name, changed);

    return changed.length;
  }

  // On a new device the app made a cube to start with: beside the user's own, it is one too many.
  private async dropUnusedCube(store: LocalStore, backup: Backup): Promise<void> {
    const [cubes, solves] = await Promise.all([store.all('cubes'), store.all('solves')]);
    const [cube] = cubes;
    const saved = backup.cubes.some(({ id }) => id === cube?.id);
    if (cubes.length !== 1 || cube.name !== null || solves.length > 0 || saved) {
      return;
    }
    if (backup.cubes.length > 0) {
      await store.deleteWhere('cubes', ({ id }) => id === cube.id);
      await store.deleteWhere('sessions', ({ cubeId }) => cubeId === cube.id);
    }
  }
}
