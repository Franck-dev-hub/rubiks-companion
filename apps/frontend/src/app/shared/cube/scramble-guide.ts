import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { CUBE_SOLVER } from './cube-pattern';
import { SOLVED_FACELETS, isSolved, turn } from './facelets';
import { CubeMove } from './cube-driver';
import { SmartCubeService } from './smart-cube.service';

const TURNS: Record<string, number> = { '': 1, '2': 2, "'": 3 };
const OUTER_TURN = /^[URFDLB][2']?$/;
// A way still unknown after this long is told as failed, though a late one still shows.
const SOLVE_TIMEOUT_MS = 15_000;

function quarterTurns(move: string): number {
  return TURNS[move.slice(1)] ?? 0;
}

function asMove(face: string, turns: number): string | null {
  return ['', face, `${face}2`, `${face}'`][turns] || null;
}

// Past that many moves off the path, undoing them all is longer than a new one.
const MOST_CORRECTIONS = 10;

const OPPOSITE: Record<string, string> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };

function undo(move: string): string {
  return asMove(move[0], 4 - quarterTurns(move)) ?? '';
}

// What is left of the path after a move. A wrong one only adds its undoing in front: the rest never changes.
function after(path: readonly string[], move: string): string[] {
  // Two opposite faces turn in either order.
  const at = path[0]?.[0] === OPPOSITE[move[0]] && path[1]?.[0] === move[0] ? 1 : 0;
  if (path[at]?.[0] !== move[0]) {
    return [undo(move), ...path];
  }
  const rest = asMove(move[0], (quarterTurns(path[at]) - quarterTurns(move) + 4) % 4);

  return [...path.slice(0, at), ...(rest === null ? [] : [rest]), ...path.slice(at + 1)];
}

// The way back, then the path: they may meet on the same face.
function joined(way: readonly string[], path: readonly string[]): string[] {
  const [last, next] = [way.at(-1), path[0]];
  if (last === undefined || next === undefined || last[0] !== next[0]) {
    return [...way, ...path];
  }
  const both = asMove(last[0], (quarterTurns(last) + quarterTurns(next)) % 4);

  return [...way.slice(0, -1), ...(both === null ? [] : [both]), ...path.slice(1)];
}

// The cube reports outer turns only: a scramble with any other move has no state to reach.
function targetOf(scramble: string): string | null {
  const moves = scramble.split(' ').filter(Boolean);

  return moves.every((move) => OUTER_TURN.test(move)) ? moves.reduce(turn, SOLVED_FACELETS) : null;
}

// The moves left to bring the connected cube to a scramble: set once, they only get shorter or corrected in front.
@Injectable()
export class ScrambleGuide {
  private readonly cube = inject(SmartCubeService);
  private readonly solve = inject(CUBE_SOLVER);
  private scramble: string | null = null;
  private target: string | null = null;
  // The cube's state the path, or the one being worked out, starts from.
  private from: string | null = null;
  private request = 0;
  private working = false;
  // The path to go on with, once back from moves the cube did not tell one by one.
  private kept: readonly string[] = [];
  // Of the path as first given.
  private length = 0;
  private timeout: ReturnType<typeof setTimeout> | undefined;
  // null without a state to compare with: the path then tells alone.
  private readonly atTarget = signal<boolean | null>(null);

  // null while there is nothing to follow, or while the way is being worked out.
  readonly path = signal<string[] | null>(null);
  // true when the last way asked for failed, or has not come within the timeout.
  readonly failed = signal(false);
  readonly scrambled = computed(() => this.atTarget() ?? this.path()?.length === 0);
  // The time of the move that brings the cube to the scramble.
  readonly reached = new Subject<number>();
  // The time of the first move after the scramble.
  readonly left = new Subject<number>();

  constructor() {
    const moves = this.cube.moves.subscribe((move) => this.onMove(move));
    inject(DestroyRef).onDestroy(() => {
      moves.unsubscribe();
      clearTimeout(this.timeout);
    });
  }

  // Works the way out again from the cube as it is now, dropping a way worked out for an older state.
  retry(): void {
    if (this.scramble !== null) {
      this.path.set(null);
      void this.workOut(this.kept);
    }
  }

  follow(scramble: string | null): void {
    const followed = this.cube.status() === 'connected' ? scramble : null;
    // Some cubes send their whole state after each move: working out the way again would turn it around.
    if (
      followed !== null &&
      followed === this.scramble &&
      this.from === this.cube.facelets() &&
      (this.working || this.path() !== null)
    ) {
      return;
    }
    // What was left before moves the cube did not tell one by one.
    const kept =
      followed !== this.scramble ? [] : this.working ? this.kept : (this.path() ?? this.kept);
    this.scramble = followed;
    this.target = this.scramble === null ? null : targetOf(this.scramble);
    this.atTarget.set(this.target === null ? null : this.cube.facelets() === this.target);
    if (this.scramble === null) {
      this.stop(null);
    } else if (this.atTarget()) {
      this.stop([]);
    } else if (isSolved(this.cube.facelets())) {
      this.stop(this.scramble.split(' ').filter(Boolean));
    } else {
      void this.workOut(kept);
    }
  }

  private onMove({ move, hostMs }: CubeMove): void {
    if (this.scramble === null) {
      return;
    }
    if (this.target !== null) {
      const wasAtTarget = this.atTarget();
      this.atTarget.set(this.cube.facelets() === this.target);
      if (this.atTarget()) {
        this.stop([]);
        this.reached.next(hostMs);

        return;
      }
      if (wasAtTarget) {
        this.left.next(hostMs);
        // The move may have started the timer, which no longer needs a way to the scramble.
        if (this.scramble === null) {
          return;
        }
      }
    }

    const path = this.path();
    if (this.working || path === null) {
      // A path still being worked out is for a state the cube has left.
      void this.workOut(this.kept);
    } else {
      const left = after(path, move);
      if (left.length > this.length + MOST_CORRECTIONS) {
        void this.workOut([]);
      } else {
        this.from = this.cube.facelets();
        this.path.set(left);
      }
    }
  }

  private stop(path: string[] | null): void {
    this.request++;
    this.from = this.cube.facelets();
    this.working = false;
    this.kept = [];
    this.length = path?.length ?? 0;
    this.settle(path, false);
  }

  private settle(path: string[] | null, failed: boolean): void {
    clearTimeout(this.timeout);
    this.path.set(path);
    this.failed.set(failed);
  }

  // From the cube to where the kept path starts, or all the way without one.
  private async workOut(kept: readonly string[]): Promise<void> {
    const request = ++this.request;
    const start = [this.scramble ?? '', ...[...kept].reverse().map(undo)].join(' ').trim();
    this.kept = kept;
    this.from = this.cube.facelets();
    this.working = true;
    this.failed.set(false);
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.failed.set(true), SOLVE_TIMEOUT_MS);
    try {
      const way = await this.solve(this.cube.facelets(), start);
      if (request === this.request) {
        this.settle(joined(way, kept), false);
        this.length = this.path()?.length ?? 0;
      }
    } catch {
      if (request === this.request) {
        this.settle(null, true);
      }
    } finally {
      if (request === this.request) {
        this.working = false;
      }
    }
  }
}
