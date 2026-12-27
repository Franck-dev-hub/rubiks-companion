import { Injectable, InjectionToken, inject } from '@angular/core';
import { EventId, eventById } from '../../shared/cubes/events';

export type ScrambleGenerator = (event: EventId) => Promise<string>;

// Loaded on first use: cubing.js is large and runs its solver in a worker.
export const SCRAMBLE_GENERATOR = new InjectionToken<ScrambleGenerator>('ScrambleGenerator', {
  providedIn: 'root',
  factory: () => async (event: EventId) => {
    const [{ randomScrambleForEvent }, { setSearchDebug }] = await Promise.all([
      import('cubing/scramble'),
      import('cubing/search'),
    ]);
    // The esbuild path is the one that works in Angular's build, and logPerf warns on each scramble.
    setSearchDebug({ logPerf: false, prioritizeEsbuildWorkaroundForWorkerInstantiation: true });

    return (await randomScrambleForEvent(eventById(event).scrambleEvent)).toString();
  },
});

@Injectable({ providedIn: 'root' })
export class ScrambleService {
  private readonly generate = inject(SCRAMBLE_GENERATOR);
  private upcoming: { event: EventId; scramble: Promise<string> } | null = null;

  // Prepares the following scramble in the background, so the next solve never waits.
  // A scramble prepared for another event is dropped.
  async next(event: EventId): Promise<string> {
    const prepared = this.upcoming?.event === event ? this.upcoming.scramble : null;
    const current = prepared ?? this.generate(event);
    this.upcoming = { event, scramble: this.prepare(event) };

    try {
      return await current;
    } catch (error) {
      // A failed prepared scramble is replaced, a failed fresh one is reported.
      if (prepared === null) {
        throw error;
      }

      return this.generate(event);
    }
  }

  private prepare(event: EventId): Promise<string> {
    const upcoming = this.generate(event);
    // Marked as handled: its error is dealt with when next() takes it.
    upcoming.catch(() => undefined);

    return upcoming;
  }
}
