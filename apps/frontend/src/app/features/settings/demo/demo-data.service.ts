import { Injectable, computed, inject, isDevMode } from '@angular/core';
import { NOW } from '../../../core/clock';
import { LOCAL_STORE } from '../../../core/local-store';
import { AppVersionService } from '../../../core/version/app-version.service';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { SolvesService } from '../../../shared/solves/solves.service';
import { DEMO_PREFIX, DemoProfile, demoData } from './demo-data';

export function isTestStage(devMode: boolean, version: string): boolean {
  return devMode || /-rc\.\d+$/.test(version);
}

// Fixtures of the data the browser holds: the database's never reach it.
@Injectable({ providedIn: 'root' })
export class DemoDataService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly version = inject(AppVersionService).version;

  // Preprod runs the release candidates, prod never does.
  readonly available = computed(() => isTestStage(isDevMode(), this.version()));
  readonly loaded = computed(() => this.cubes.cubes().some(({ id }) => id.startsWith(DEMO_PREFIX)));

  // In place of the profile before: two would mix their training.
  async load(profile: DemoProfile, name: string): Promise<void> {
    await this.clear();
    const store = await this.store;
    const data = demoData(profile, name, this.now());
    await store.putAll('cubes', data.cubes);
    await store.putAll('sessions', data.sessions);
    await store.putAll('solves', data.solves);
    await store.putAll('drills', data.drills);
    await this.solves.load();
    this.cubes.select(data.sessions[0].id);
  }

  async remove(): Promise<void> {
    await this.clear();
    await this.solves.load();
  }

  private async clear(): Promise<void> {
    const store = await this.store;
    const isDemo = (value: { id: string; cubeId?: string }): boolean =>
      value.id.startsWith(DEMO_PREFIX) || (value.cubeId?.startsWith(DEMO_PREFIX) ?? false);
    await store.deleteWhere('cubes', isDemo);
    await store.deleteWhere('sessions', isDemo);
    await store.deleteWhere('solves', isDemo);
    await store.deleteWhere('drills', isDemo);
  }
}
