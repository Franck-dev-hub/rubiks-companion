import { InjectionToken, Signal, inject } from '@angular/core';
import { Cube, Session } from '../cubes/cube';
import { CubesService } from '../cubes/cubes.service';
import { EventId, WcaEvent } from '../cubes/events';

// What the picker reads and changes: the timer's session, unless a page provides a choice of its own.
export interface SessionChoice {
  readonly cube: Signal<Cube | null>;
  readonly event: Signal<WcaEvent | null>;
  // Null for every session of the event, where the choice allows it.
  readonly session: Signal<Session | null>;
  readonly allowsAll: boolean;
  selectCube(cubeId: string): void;
  selectEvent(cubeId: string, event: EventId): void;
  select(sessionId: string | null): void;
}

export const SESSION_CHOICE = new InjectionToken<SessionChoice>('SessionChoice', {
  providedIn: 'root',
  factory: () => {
    const cubes = inject(CubesService);

    return {
      cube: cubes.cube,
      event: cubes.event,
      session: cubes.session,
      allowsAll: false,
      selectCube: (cubeId) => cubes.selectCube(cubeId),
      selectEvent: (cubeId, event) => cubes.selectEvent(cubeId, event),
      select: (sessionId) => sessionId !== null && cubes.select(sessionId),
    };
  },
});
