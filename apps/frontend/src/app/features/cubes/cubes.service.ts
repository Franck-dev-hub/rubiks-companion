import { moveItemInArray } from '@angular/cdk/drag-drop';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, defaultCubeAndSession } from '../../core/local-store';
import { Cube, Session, StickerColour } from './cube';
import { EventId, Puzzle, eventById, mainEventOf } from './events';

const SELECTION_KEY = 'rubiks-companion.session';
const LAST_USED_KEY = 'rubiks-companion.last-sessions';

// The user's cubes and sessions, and the session the timer records into.
@Injectable({ providedIn: 'root' })
export class CubesService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly allCubes = signal<Cube[]>([]);
  private readonly allSessions = signal<Session[]>([]);
  private readonly selectedId = signal<string | null>(localStorage.getItem(SELECTION_KEY));
  // The session last used on each cube, and on each event of a cube: keys 'cube' and 'cube/event'.
  private readonly lastUsed = new Map<string, string>(
    Object.entries(
      JSON.parse(localStorage.getItem(LAST_USED_KEY) ?? '{}') as Record<string, string>,
    ),
  );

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
    this.allCubes.set(withOrder(await store.all('cubes')));
    this.allSessions.set(withOrder(await store.all('sessions')));

    if (this.cubes().length === 0) {
      const { cube, session } = defaultCubeAndSession(this.now());
      await this.saveCube(cube);
      await this.saveSession(session);
    }
  }

  select(sessionId: string): void {
    this.selectedId.set(sessionId);
    const session = this.sessions().find((s) => s.id === sessionId);
    if (session !== undefined) {
      this.lastUsed.set(session.cubeId, session.id);
      this.lastUsed.set(`${session.cubeId}/${session.event}`, session.id);
      localStorage.setItem(LAST_USED_KEY, JSON.stringify(Object.fromEntries(this.lastUsed)));
    }
  }

  // The session last used on the cube, or on one of its events, else the first one listed.
  lastSessionOf(cubeId: string, event?: EventId): Session | null {
    const candidates = this.sessions().filter(
      (session) => session.cubeId === cubeId && (event === undefined || session.event === event),
    );
    const lastId = this.lastUsed.get(event === undefined ? cubeId : `${cubeId}/${event}`);

    return candidates.find((session) => session.id === lastId) ?? candidates[0] ?? null;
  }

  sessionsOf(cubeId: string, event: EventId): Session[] {
    return this.sessions().filter(
      (session) => session.cubeId === cubeId && session.event === event,
    );
  }

  // A new cube comes with a default session on its main event, and becomes the selected one.
  async addCube(name: string | null, puzzle: Puzzle, smart: boolean): Promise<Cube> {
    const now = this.now();
    const cube: Cube = {
      id: uuidv7(),
      name,
      puzzle,
      smart,
      colours: null,
      icon: null,
      order: nextOrder(this.allCubes()),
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
    const session: Session = {
      id: uuidv7(),
      cubeId,
      event,
      name,
      colour,
      order: nextOrder(this.allSessions()),
      ...fresh(this.now()),
    };
    await this.saveSession(session);

    return session;
  }

  async updateCube(
    id: string,
    changes: Pick<Partial<Cube>, 'name' | 'smart' | 'colours' | 'icon'>,
  ): Promise<void> {
    const current = this.allCubes().find((cube) => cube.id === id);
    if (current !== undefined) {
      await this.saveCube({ ...current, ...changes, updatedAt: this.now() });
    }
  }

  // Its sessions go with it, at the same time, so restoring brings back exactly those.
  async removeCube(id: string, at: number): Promise<void> {
    await this.saveCube({ ...this.findCube(id), deletedAt: at, updatedAt: this.now() });
    const live = this.sessions().filter((session) => session.cubeId === id);
    await Promise.all(live.map((session) => this.removeSession(session.id, at)));
  }

  async restoreCube(id: string, at: number): Promise<void> {
    await this.saveCube({ ...this.findCube(id), deletedAt: null, updatedAt: this.now() });
    const removed = this.allSessions().filter(
      (session) => session.cubeId === id && session.deletedAt === at,
    );
    await Promise.all(removed.map((session) => this.restoreSession(session.id)));
  }

  // Moves a cube from one place of the list to another, by dragging or with the arrows.
  async reorderCubes(from: number, to: number): Promise<void> {
    await this.reorder(this.cubes(), from, to, (cube) => this.saveCube(cube));
  }

  // Sessions are ordered within their cube and event, the list the picker shows.
  async reorderSessions(cubeId: string, event: EventId, from: number, to: number): Promise<void> {
    await this.reorder(this.sessionsOf(cubeId, event), from, to, (session) =>
      this.saveSession(session),
    );
  }

  private async reorder<T extends Cube | Session>(
    list: T[],
    from: number,
    to: number,
    save: (record: T) => Promise<void>,
  ): Promise<void> {
    if (from === to || to < 0 || to >= list.length) {
      return;
    }

    const moved = [...list];
    moveItemInArray(moved, from, to);
    const now = this.now();
    await Promise.all(
      moved.map((record, index) =>
        record.order === index + 1 ? null : save({ ...record, order: index + 1, updatedAt: now }),
      ),
    );
  }

  async renameSession(id: string, name: string | null): Promise<void> {
    await this.updateSession(id, { name });
  }

  // Tombstoned at a given time, so its solves deleted with it share that time and come back together.
  async removeSession(id: string, at: number): Promise<void> {
    await this.updateSession(id, { deletedAt: at });
  }

  async restoreSession(id: string): Promise<void> {
    await this.updateSession(id, { deletedAt: null });
  }

  private async updateSession(id: string, changes: Partial<Session>): Promise<void> {
    const current = this.allSessions().find((session) => session.id === id);
    if (current !== undefined) {
      await this.saveSession({ ...current, ...changes, updatedAt: this.now() });
    }
  }

  private findCube(id: string): Cube {
    return this.allCubes().find((cube) => cube.id === id) as Cube;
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

interface Listed {
  deletedAt: number | null;
  createdAt: number;
  order: number;
}

function alive<T extends Listed>(records: T[]): T[] {
  return records
    .filter((record) => record.deletedAt === null)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

// Records saved before the order existed keep their creation order.
function withOrder<T extends Omit<Listed, 'order'> & { order?: number }>(
  records: T[],
): (T & Listed)[] {
  return records.map((record) => ({ ...record, order: record.order ?? record.createdAt }));
}

function nextOrder(records: Listed[]): number {
  return Math.max(0, ...records.map((record) => record.order)) + 1;
}

function fresh(now: number) {
  return { createdAt: now, updatedAt: now, deletedAt: null };
}
