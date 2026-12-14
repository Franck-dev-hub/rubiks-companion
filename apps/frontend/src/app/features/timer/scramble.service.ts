import { Injectable, InjectionToken, inject } from '@angular/core';

export type ScrambleGenerator = () => Promise<string>;

// Loaded on first use: cubing.js is large and runs its solver in a worker.
export const SCRAMBLE_GENERATOR = new InjectionToken<ScrambleGenerator>('ScrambleGenerator', {
  providedIn: 'root',
  factory: () => async () => {
    const [{ randomScrambleForEvent }, { setSearchDebug }] = await Promise.all([
      import('cubing/scramble'),
      import('cubing/search'),
    ]);
    // The esbuild path is the one that works in Angular's build, and logPerf warns on each scramble.
    setSearchDebug({ logPerf: false, prioritizeEsbuildWorkaroundForWorkerInstantiation: true });

    return (await randomScrambleForEvent('333')).toString();
  },
});

@Injectable({ providedIn: 'root' })
export class ScrambleService {
  private readonly generate = inject(SCRAMBLE_GENERATOR);
  private upcoming: Promise<string> | null = null;

  // Prepares the following scramble in the background, so the next solve never waits.
  async next(): Promise<string> {
    const prepared = this.upcoming;
    const current = prepared ?? this.generate();
    this.upcoming = this.prepare();

    try {
      return await current;
    } catch (error) {
      // A failed prepared scramble is replaced, a failed fresh one is reported.
      if (prepared === null) {
        throw error;
      }

      return this.generate();
    }
  }

  private prepare(): Promise<string> {
    const upcoming = this.generate();
    // Marked as handled: its error is dealt with when next() takes it.
    upcoming.catch(() => undefined);

    return upcoming;
  }
}
