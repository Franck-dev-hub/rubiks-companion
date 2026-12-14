import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, defaultCubeAndSession } from '../../core/local-store';
import { Cube, Session, StickerColour } from './cube';
import { EventId, Puzzle, eventById, mainEventOf } from './events';

const SELECTION_KEY = 'rubiks-companion.session';

// The user's cubes and sessions, and the session the timer records into.
@Injectable({ providedIn: 'root' })
export class CubesService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly allCubes = signal<Cube[]>([]);
  private readonly allSessions = signal<Session[]>([]);
  private readonly selectedId = signal<string | null>(localStorage.getItem(SELECTION_KEY));

  readonly cubes = computed(() => alive(this.allCubes()));
  readonly sessions = computed(() => alive(this.allSessions()));

  // The selected session, else the first one left: there is always one once loaded.
  readonly session = computed(() => {
    const sessions = this.sessions();

    return sessions.find((session) => session.id === this.selectedId()) ?? sessions[0] ?? null;
  });
  readonly cube = computed(() => {
    const session = this.session();

    return this.cubes().find((cube) => cube.id === session?.cubeId) ?? null;
  });
  readonly event = computed(() => {
    const session = this.session();

    return session === null ? null : eventById(session.event);
  });

  constructor() {
    effect(() => {
      const id = this.session()?.id;
      if (id !== undefined) {
        localStorage.setItem(SELECTION_KEY, id);
      }
    });
  }

  async load(): Promise<void> {
    const store = await this.store;
    this.allCubes.set(await store.all('cubes'));
    this.allSessions.set(await store.all('sessions'));

    if (this.cubes().length === 0) {
      const { cube, session } = defaultCubeAndSession(this.now());
      await this.saveCube(cube);
      await this.saveSession(session);
    }
  }

  select(sessionId: string): void {
    this.selectedId.set(sessionId);
  }

  sessionsOf(cubeId: string, event: EventId): Session[] {
    return this.sessions().filter(
      (session) => session.cubeId === cubeId && session.event === event,
    );
  }

  // A new cube comes with a default session on its main event, and becomes the selected one.
  async addCube(name: string, puzzle: Puzzle, smart: boolean): Promise<Cube> {
    const now = this.now();
    const cube: Cube = {
      id: uuidv7(),
      name,
      puzzle,
      smart,
      colours: null,
      icon: null,
      ...fresh(now),
    };
    await this.saveCube(cube);
    const session = await this.addSession(cube.id, mainEventOf(puzzle), null, 'blue');
    this.select(session.id);

    return cube;
  }

  async addSession(
    cubeId: string,
    event: EventId,
    name: string | null,
    colour: StickerColour,
  ): Promise<Session> {
    const session: Session = { id: uuidv7(), cubeId, event, name, colour, ...fresh(this.now()) };
    await this.saveSession(session);

    return session;
  }

  private async saveCube(cube: Cube): Promise<void> {
    await (await this.store).put('cubes', cube);
    this.allCubes.update((cubes) => [...cubes.filter((c) => c.id !== cube.id), cube]);
  }

  private async saveSession(session: Session): Promise<void> {
    await (await this.store).put('sessions', session);
    this.allSessions.update((sessions) => [
      ...sessions.filter((s) => s.id !== session.id),
      session,
    ]);
  }
}

function alive<T extends { deletedAt: number | null; createdAt: number }>(records: T[]): T[] {
  return records
    .filter((record) => record.deletedAt === null)
    .sort((a, b) => a.createdAt - b.createdAt);
}

function fresh(now: number) {
  return { createdAt: now, updatedAt: now, deletedAt: null };
}
