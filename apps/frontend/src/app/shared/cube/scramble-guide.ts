import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { CUBE_SOLVER } from './cube-pattern';
import { SOLVED_FACELETS, isSolved, turn } from './facelets';
import { CubeMove } from './cube-driver';
import { SmartCubeService } from './smart-cube.service';

const TURNS: Record<string, number> = { '': 1, '2': 2, "'": 3 };
const OUTER_TURN = /^[URFDLB][2']?$/;

function quarterTurns(move: string): number {
  return TURNS[move.slice(1)] ?? 0;
}

function asMove(face: string, turns: number): string | null {
  return ['', face, `${face}2`, `${face}'`][turns] || null;
}

// The cube reports outer turns only: a scramble with any other move has no state to reach.
function targetOf(scramble: string): string | null {
  const moves = scramble.split(' ').filter(Boolean);

  return moves.every((move) => OUTER_TURN.test(move)) ? moves.reduce(turn, SOLVED_FACELETS) : null;
}

// The moves left to bring the connected cube to a scramble, worked out again whenever it strays.
@Injectable()
export class ScrambleGuide {
  private readonly cube = inject(SmartCubeService);
  private readonly solve = inject(CUBE_SOLVER);
  private scramble: string | null = null;
  private target: string | null = null;
  private request = 0;
  private working = false;
  // null without a state to compare with: the path then tells alone.
  private readonly atTarget = signal<boolean | null>(null);

  // null while there is nothing to follow, or while the way is being worked out.
  readonly path = signal<string[] | null>(null);
  readonly scrambled = computed(() => this.atTarget() ?? this.path()?.length === 0);
  // The time of the move that brings the cube to the scramble.
  readonly reached = new Subject<number>();
  // The time of the first move after the scramble.
  readonly left = new Subject<number>();

  constructor() {
    const moves = this.cube.moves.subscribe((move) => this.onMove(move));
    inject(DestroyRef).onDestroy(() => moves.unsubscribe());
  }

  follow(scramble: string | null): void {
    this.scramble = this.cube.status() === 'connected' ? scramble : null;
    this.target = this.scramble === null ? null : targetOf(this.scramble);
    this.atTarget.set(this.target === null ? null : this.cube.facelets() === this.target);
    if (this.scramble === null) {
      this.stop(null);
    } else if (this.atTarget()) {
      this.stop([]);
    } else if (isSolved(this.cube.facelets())) {
      this.stop(this.scramble.split(' ').filter(Boolean));
    } else {
      void this.workOut();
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

    const next = this.path()?.[0];
    // A path still being worked out is for a state the cube has left.
    if (!this.working && next !== undefined && next[0] === move[0]) {
      const path = this.path() ?? [];
      const rest = asMove(next[0], (quarterTurns(next) - quarterTurns(move) + 4) % 4);
      this.path.set(rest === null ? path.slice(1) : [rest, ...path.slice(1)]);
    } else {
      void this.workOut();
    }
  }

  private stop(path: string[] | null): void {
    this.request++;
    this.working = false;
    this.path.set(path);
  }

  private async workOut(): Promise<void> {
    const request = ++this.request;
    const scramble = this.scramble ?? '';
    this.working = true;
    try {
      const path = await this.solve(this.cube.facelets(), scramble);
      if (request === this.request) {
        this.path.set(path);
      }
    } catch {
      if (request === this.request) {
        this.path.set(null);
      }
    } finally {
      if (request === this.request) {
        this.working = false;
      }
    }
  }
}
