import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { CubeMove } from '../../shared/cube/cube-driver';
import { isSolved } from '../../shared/cube/facelets';
import { ScrambleGuide } from '../../shared/cube/scramble-guide';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { solveMoves } from '../../shared/cube/solve-clock';
import { CubesService } from '../../shared/cubes/cubes.service';
import { SolveMove } from '../../shared/solves/solve';
import { ScrambleState } from './scramble/scramble-state.service';
import { TimerClock } from './timer-clock.service';
import { TimerSettingsService } from '../../core/timer-settings.service';

// The connected cube drives the timer, inspects, starts and stops it, and keeps the moves of each solve.
@Injectable()
export class CubeStart {
  // First: the guide must see each move before the stop on a solved cube does.
  private readonly guide = inject(ScrambleGuide);
  private readonly smartCube = inject(SmartCubeService);
  private readonly cubes = inject(CubesService);
  private readonly settings = inject(TimerSettingsService);
  private readonly scramble = inject(ScrambleState);
  private readonly clock = inject(TimerClock);
  private sheetOpen: () => boolean = () => false;
  // The moves since the timer started at startedAt, the one that started it first.
  private solve: { startedAt: number; moves: CubeMove[] } = { startedAt: NaN, moves: [] };

  constructor() {
    this.clock.movesWith((startedAt) => this.handTimed(startedAt));

    // After the guide, which may start the timer on this very move.
    const kept = this.smartCube.moves.subscribe((move) => {
      const state = this.clock.state();
      if (state.phase !== 'running') {
        return;
      }
      if (this.solve.startedAt !== state.startedAt) {
        this.solve = { startedAt: state.startedAt, moves: [] };
      }
      this.solve.moves.push(move);

      if (this.settings.cubeTimer() && isSolved(this.smartCube.facelets())) {
        const fitted = solveMoves(this.solve.moves);
        this.clock.dispatch(
          state.byCube === true
            ? { type: 'stop', timeMs: fitted.at(-1)?.atMs ?? 0, moves: fitted }
            : {
                type: 'stop',
                timeMs: Math.round(move.hostMs - state.startedAt),
                moves: this.handTimed(state.startedAt),
              },
        );
      }
    });

    const reached = this.guide.reached.subscribe((at) => {
      if (this.settings.inspection() && this.cubeStarts()) {
        this.clock.dispatch({ type: 'inspect', at });
      }
    });
    const left = this.guide.left.subscribe((at) => {
      if (this.cubeStarts()) {
        this.clock.dispatch({ type: 'start', at });
        // At once: the guide works the way out again on this very move otherwise.
        if (this.clock.running()) {
          this.guide.follow(null);
        }
      }
    });
    inject(DestroyRef).onDestroy(() => {
      kept.unsubscribe();
      reached.unsubscribe();
      left.unsubscribe();
    });

    // Never while running: every move of the solve would start the solver again.
    effect(() => {
      const followed =
        this.cubes.event()?.puzzle === '333' &&
        this.settings.scrambles() === 'generated' &&
        !this.clock.running()
          ? this.scramble.scramble()
          : null;
      this.smartCube.status();
      this.smartCube.synced();
      untracked(() => this.guide.follow(followed));
    });
  }

  // A move made behind an open sheet or dialog starts nothing.
  guardWith(sheetOpen: () => boolean): void {
    this.sheetOpen = sheetOpen;
  }

  // On the device's clock, from the start of the timer: a hand started or stopped it.
  private handTimed(startedAt: number): SolveMove[] | null {
    if (this.smartCube.status() !== 'connected' || this.cubes.event()?.puzzle !== '333') {
      return null;
    }
    const moves = this.solve.startedAt === startedAt ? this.solve.moves : [];

    return moves.map(({ move, hostMs }) => ({ move, atMs: Math.round(hostMs - startedAt) }));
  }

  // Blindfolded, the time includes the memorisation, so it starts before the first move.
  private cubeStarts(): boolean {
    const event = this.cubes.event();

    return (
      this.settings.cubeTimer() &&
      this.settings.timeEntry() === 'timer' &&
      event?.puzzle === '333' &&
      event.kind !== 'bf' &&
      this.settings.scrambles() === 'generated' &&
      this.cubes.cube() !== null &&
      !this.sheetOpen()
    );
  }
}
