import { Injectable, computed, inject, signal } from '@angular/core';
import { Drill } from '../../core/drill';
import { LOCAL_STORE } from '../../core/local-store';
import { CubesService } from '../../shared/cubes/cubes.service';
import { EventId, eventById } from '../../shared/cubes/events';
import { SessionChoice } from '../../shared/session-picker/session-choice';
import { SolvesService } from '../../shared/solves/solves.service';

interface Place {
  cubeId: string;
  event: EventId;
  sessionId: string | null;
}

// What the stats show. Apart from the timer's session: looking at a cube must not record into it.
@Injectable()
export class StatsScope implements SessionChoice {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly store = inject(LOCAL_STORE);
  private readonly chosen = signal<Place | null>(null);
  // The timer's cube and event, until another one is chosen.
  private readonly place = computed(() => this.chosen() ?? this.whole(this.cubes.session()));

  readonly drills = signal<readonly Drill[]>([]);
  readonly allowsAll = true;
  readonly cube = computed(
    () => this.cubes.cubes().find(({ id }) => id === this.place()?.cubeId) ?? null,
  );
  readonly event = computed(() => {
    const place = this.place();

    return place === null ? null : eventById(place.event);
  });
  readonly sessions = computed(() => {
    const place = this.place();

    return place === null ? [] : this.cubes.sessionsOf(place.cubeId, place.event);
  });
  readonly session = computed(
    () => this.sessions().find(({ id }) => id === this.place()?.sessionId) ?? null,
  );
  readonly newestFirst = computed(() => {
    const session = this.session();
    const ids = new Set((session === null ? this.sessions() : [session]).map(({ id }) => id));

    return this.solves.live().filter(({ sessionId }) => ids.has(sessionId));
  });

  async load(): Promise<void> {
    const [drills] = await Promise.all([(await this.store).all('drills'), this.solves.load()]);
    this.drills.set(drills.filter(({ deletedAt }) => deletedAt === null));
  }

  selectCube(cubeId: string): void {
    this.chosen.set(this.whole(this.cubes.lastSessionOf(cubeId)));
  }

  selectEvent(cubeId: string, event: EventId): void {
    this.chosen.set({ cubeId, event, sessionId: null });
  }

  select(sessionId: string | null): void {
    const place = this.place();
    if (place !== null) {
      this.chosen.set({ ...place, sessionId });
    }
  }

  private whole(from: Pick<Place, 'cubeId' | 'event'> | null): Place | null {
    return from && { cubeId: from.cubeId, event: from.event, sessionId: null };
  }
}
