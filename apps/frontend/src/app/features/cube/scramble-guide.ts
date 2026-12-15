import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { CUBE_SOLVER } from './cube-pattern';
import { isSolved } from './facelets';
import { SmartCubeService } from './smart-cube.service';

const TURNS: Record<string, number> = { '': 1, '2': 2, "'": 3 };

function quarterTurns(move: string): number {
  return TURNS[move.slice(1)] ?? 0;
}

function asMove(face: string, turns: number): string | null {
  return ['', face, `${face}2`, `${face}'`][turns] || null;
}

// The moves left to bring the connected cube to a scramble, worked out again whenever it strays.
@Injectable()
export class ScrambleGuide {
  private readonly cube = inject(SmartCubeService);
  private readonly solve = inject(CUBE_SOLVER);
  private scramble: string | null = null;
  private request = 0;

  // null while there is nothing to follow, or while the way is being worked out.
  readonly path = signal<string[] | null>(null);

  constructor() {
    const moves = this.cube.moves.subscribe(({ move }) => this.onMove(move));
    inject(DestroyRef).onDestroy(() => moves.unsubscribe());
  }

  follow(scramble: string | null): void {
    this.scramble = scramble;
    if (scramble === null || this.cube.status() !== 'connected') {
      this.request++;
      this.path.set(null);
    } else if (isSolved(this.cube.facelets())) {
      this.request++;
      this.path.set(scramble.split(' ').filter(Boolean));
    } else {
      void this.workOut();
    }
  }

  private onMove(move: string): void {
    const path = this.path();
    if (path === null || this.scramble === null) {
      return;
    }
    const next = path[0];
    if (next !== undefined && next[0] === move[0]) {
      const left = asMove(next[0], (quarterTurns(next) - quarterTurns(move) + 4) % 4);
      this.path.set(left === null ? path.slice(1) : [left, ...path.slice(1)]);
    } else {
      void this.workOut();
    }
  }

  private async workOut(): Promise<void> {
    const request = ++this.request;
    const scramble = this.scramble ?? '';
    try {
      const path = await this.solve(this.cube.facelets(), scramble);
      if (request === this.request) {
        this.path.set(path);
      }
    } catch {
      if (request === this.request) {
        this.path.set(null);
      }
    }
  }
}
