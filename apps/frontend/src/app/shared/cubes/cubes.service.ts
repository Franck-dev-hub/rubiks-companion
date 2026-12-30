import { moveItemInArray } from '@angular/cdk/drag-drop';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, defaultCubeAndSession } from '../../core/local-store';
import { SolvingMethod } from '../training/solving-method';
import { Cube, STICKER_COLOURS, Session, StickerColour } from './cube';
import { EventId, Puzzle, eventById, eventsOf, mainEventOf } from './events';
import { alive, fresh, nextOrder, withOrder } from './listed';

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

  // Null only before the first load. An older version could store the id of a cube left without a session.
  readonly session = computed(() => {
    const id = this.selectedId();
    const sessions = this.sessions();

    return (
      sessions.find((session) => session.id === id) ??
      sessions.find((session) => session.cubeId === id) ??
      sessions[0] ??
      null
    );
  });
  readonly cube = computed(
    () => this.cubes().find((cube) => cube.id === this.session()?.cubeId) ?? null,
  );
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
    // Set together: a cube seen without its session would be remembered as the selection.
    const [cubes, sessions] = await Promise.all([store.all('cubes'), store.all('sessions')]);
    this.allCubes.set(withOrder(cubes));
    this.allSessions.set(withOrder(sessions));

    if (this.cubes().length === 0) {
      const { cube, session } = defaultCubeAndSession(this.now());
      await this.saveSession(session);
      await this.saveCube(cube);
    }
    for (const cube of this.cubes()) {
      await this.addDefaultSessions(cube);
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

  // A cube comes back on the session last used on it, so one tap is enough.
  selectCube(cubeId: string): void {
    this.selectLast(this.lastSessionOf(cubeId));
  }

  selectEvent(cubeId: string, event: EventId): void {
    this.selectLast(this.lastSessionOf(cubeId, event));
  }

  private selectLast(session: Session | null): void {
    if (session !== null) {
      this.select(session.id);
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

  // A new cube comes with a default session on each event, and becomes the selected one
  // unless added by an import, which leaves the cube in hand selected.
  async addCube(name: string | null, puzzle: Puzzle, smart: boolean, pick = true): Promise<Cube> {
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
    await this.addDefaultSessions(cube);
    if (pick) {
      this.select(this.sessionsOf(cube.id, mainEventOf(puzzle))[0].id);
    }

    return cube;
  }

  // Every event of a cube keeps a session, so the timer has only to pick one.
  private async addDefaultSessions(cube: Cube): Promise<void> {
    for (const { id } of eventsOf(cube.puzzle)) {
      if (this.sessionsOf(cube.id, id).length === 0) {
        await this.addSession(cube.id, id, null, this.freeColour(cube.id));
      }
    }
  }

  // The first colour no session of the cube wears, so each stands out in the charts.
  freeColour(cubeId: string): StickerColour {
    const used = this.sessions()
      .filter((session) => session.cubeId === cubeId)
      .map((session) => session.colour);

    return STICKER_COLOURS.find((colour) => !used.includes(colour)) ?? 'blue';
  }

  async addSession(
    cubeId: string,
    event: EventId,
    name: string | null,
    colour: StickerColour,
    method?: SolvingMethod,
  ): Promise<Session> {
    const session: Session = {
      id: uuidv7(),
      cubeId,
      event,
      name,
      colour,
      method,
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
    await Promise.all(live.map((session) => this.updateSession(session.id, { deletedAt: at })));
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

  async editSession(id: string, changes: Pick<Session, 'name' | 'method'>): Promise<void> {
    await this.updateSession(id, changes);
  }

  // Tombstoned at a given time, so its solves deleted with it share that time and come back together.
  // The last session of an event leaves an empty default one in its place, returned for undo to take away.
  async removeSession(id: string, at: number): Promise<Session | null> {
    const removed = this.sessions().find((session) => session.id === id);
    if (removed === undefined) {
      return null;
    }

    const { cubeId, event, colour } = removed;
    const last = this.sessionsOf(cubeId, event).length === 1;
    const replacement = last ? await this.addSession(cubeId, event, null, colour) : null;
    const inUse = this.session()?.id === id;
    await this.updateSession(id, { deletedAt: at });
    if (inUse) {
      this.selectedId.set(this.lastSessionOf(cubeId, event)?.id ?? null);
    }

    return replacement;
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
