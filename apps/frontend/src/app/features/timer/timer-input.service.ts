import { Injectable, inject } from '@angular/core';
import { UndoService } from '../../core/undo.service';
import { CubesService } from '../../shared/cubes/cubes.service';
import { Penalty } from '../../shared/solves/solve';
import { SolvesService } from '../../shared/solves/solves.service';
import { ScrambleState } from './scramble/scramble-state.service';
import { TimerClock } from './timer-clock.service';
import { TimerSettingsService } from '../../core/timer-settings.service';

export interface TimerPageCommands {
  sheetOpen(): boolean;
  openShortcuts(): void;
  openPicker(): void;
}

// The keyboard and the pointer, turned into timer events and shortcuts.
@Injectable()
export class TimerInput {
  private readonly clock = inject(TimerClock);
  private readonly scramble = inject(ScrambleState);
  private readonly settings = inject(TimerSettingsService);
  private readonly solves = inject(SolvesService);
  private readonly cubes = inject(CubesService);
  private readonly undoService = inject(UndoService);
  private page: TimerPageCommands = {
    sheetOpen: () => false,
    openShortcuts: () => undefined,
    openPicker: () => undefined,
  };

  bind(page: TimerPageCommands): void {
    this.page = page;
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.page.sheetOpen() || isTyping(event)) {
      return;
    }

    if (event.key === 'Escape') {
      this.clock.cancel();

      return;
    }

    if (['idle', 'stopped'].includes(this.clock.phase()) && !event.repeat && this.shortcut(event)) {
      event.preventDefault();

      return;
    }

    // No timer to drive: the space bar keeps its use on a focused button.
    if (this.settings.timeEntry() === 'typed') {
      return;
    }

    // While running any key stops, otherwise only the space bar drives the timer.
    if (this.clock.phase() !== 'running' && event.code !== 'Space') {
      return;
    }

    // Without it, the page scrolls and a focused button is clicked on release.
    event.preventDefault();
    if (!event.repeat) {
      this.press(event.timeStamp);
    }
  }

  onKeyUp(event: KeyboardEvent): void {
    if (this.page.sheetOpen() || isTyping(event)) {
      return;
    }

    if (event.code === 'Space' && this.settings.timeEntry() === 'timer') {
      event.preventDefault();
      this.clock.dispatch({ type: 'release', at: event.timeStamp });

      return;
    }

    // Any key can stop the timer, so its release must end the stop too.
    if (this.clock.phase() === 'stopped') {
      this.clock.dispatch({ type: 'release', at: event.timeStamp });
    }
  }

  // Pointer down, not up: the time must stop when the hand leaves the cube.
  onPointerDown(event: PointerEvent): void {
    // The tap that closes the scramble menu.
    if (this.page.sheetOpen()) {
      return;
    }

    (event.target as Element).setPointerCapture?.(event.pointerId);
    this.press(event.timeStamp);
  }

  onPointerUp(event: PointerEvent): void {
    this.clock.dispatch({ type: 'release', at: event.timeStamp });
  }

  // A solve needs a cube, and a scramble that can be recorded: generated, or typed and valid.
  private press(at: number): void {
    const waiting =
      this.settings.timeEntry() === 'typed' ||
      this.cubes.cube() === null ||
      this.scramble.awaited();
    if (waiting && this.clock.phase() !== 'running') {
      return;
    }

    this.clock.dispatch({ type: 'press', at });
  }

  // The keys listed under '?': true when the key was one of them.
  private shortcut(event: KeyboardEvent): boolean {
    const command = event.ctrlKey || event.metaKey;
    if (command && event.code === 'KeyZ') {
      void this.undoService.undo();

      return true;
    }
    if (command || event.altKey) {
      return false;
    }

    const latest = this.solves.solves()[0];
    const penalties: Record<string, Penalty> = { Digit1: 'none', Digit2: '+2', Digit3: 'DNF' };
    if (event.code in penalties) {
      if (latest !== undefined) {
        void this.solves.setPenalty(latest.id, penalties[event.code]);
      }

      return true;
    }

    switch (event.key === '?' ? '?' : event.code) {
      case '?':
        this.page.openShortcuts();
        return true;
      case 'KeyN':
        if (this.settings.scrambles() === 'generated') {
          void this.scramble.nextScramble();
        }
        return true;
      case 'ArrowLeft':
      case 'ArrowRight':
        if (this.settings.scrambles() === 'generated') {
          if (event.code === 'ArrowLeft') {
            this.scramble.previousScramble();
          } else {
            this.scramble.followingScramble();
          }
        }
        return true;
      case 'KeyC':
        this.page.openPicker();
        return true;
      case 'ArrowUp':
      case 'ArrowDown':
        this.stepSession(event.code === 'ArrowUp' ? -1 : 1);
        return true;
      default:
        return false;
    }
  }

  // The sessions of the cube and event, in the picker's order.
  private stepSession(step: number): void {
    const session = this.cubes.session();
    const event = this.cubes.event();
    if (session === null || event === null) {
      return;
    }
    const sessions = this.cubes.sessionsOf(session.cubeId, event.id);
    const next = sessions[sessions.findIndex((each) => each.id === session.id) + step];
    if (next !== undefined) {
      this.cubes.select(next.id);
    }
  }
}

// Keys typed in a text field are text, not timer commands.
function isTyping(event: KeyboardEvent): boolean {
  return event.target instanceof Element && event.target.closest('textarea, input') !== null;
}
