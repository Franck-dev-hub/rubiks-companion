import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { isSolved } from '../../shared/cube/facelets';
import { ScrambleGuide } from '../../shared/cube/scramble-guide';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { CubesService } from '../../shared/cubes/cubes.service';
import { ScrambleState } from './scramble/scramble-state.service';
import { TimerClock } from './timer-clock.service';
import { TimerSettingsService } from '../../core/timer-settings.service';

// The connected cube drives the timer: inspects, starts and stops it.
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

  constructor() {
    // A solved cube stops the timer at the moment of its last move.
    const solvedStops = this.smartCube.moves.subscribe(({ hostMs }) => {
      if (
        this.clock.phase() === 'running' &&
        this.settings.stopOnSolved() &&
        isSolved(this.smartCube.facelets())
      ) {
        this.clock.dispatch({ type: 'press', at: hostMs });
        // No key is held: the next press must start a new cycle.
        this.clock.dispatch({ type: 'release', at: hostMs });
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
      solvedStops.unsubscribe();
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

  // Blindfolded, the time includes the memorisation, so it starts before the first move.
  private cubeStarts(): boolean {
    const event = this.cubes.event();

    return (
      this.settings.timeEntry() === 'timer' &&
      event?.puzzle === '333' &&
      event.kind !== 'bf' &&
      this.settings.scrambles() === 'generated' &&
      this.cubes.cube() !== null &&
      !this.sheetOpen()
    );
  }
}
