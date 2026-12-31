import { Injectable, effect, signal } from '@angular/core';

export type ScrambleMode = 'generated' | 'typed' | 'none';

export const SCRAMBLE_MODES: readonly ScrambleMode[] = ['generated', 'typed', 'none'];

// Timed by the app, or measured elsewhere and typed.
export type TimeEntry = 'timer' | 'typed';

const TIME_ENTRY_KEY = 'rubiks-companion.time-entry';
const INSPECTION_KEY = 'rubiks-companion.inspection';
const COUNTDOWN_KEY = 'rubiks-companion.inspection-countdown';
const SCRAMBLES_KEY = 'rubiks-companion.scrambles';
const CUBE_VIEW_KEY = 'rubiks-companion.cube-view';
// A new key: the app wrote "on" under the old stop-on-solved one at each opening, so it tells no choice.
const CUBE_TIMER_KEY = 'rubiks-companion.cube-timer';
const LANDSCAPE_TIMER_KEY = 'rubiks-companion.landscape-timer';

export type CubeViewMode = 'flat' | '3d';

// The timer options, kept on this device.
@Injectable({ providedIn: 'root' })
export class TimerSettingsService {
  readonly timeEntry = signal<TimeEntry>(
    localStorage.getItem(TIME_ENTRY_KEY) === 'typed' ? 'typed' : 'timer',
  );
  readonly inspection = signal(localStorage.getItem(INSPECTION_KEY) === 'on');
  // Off as in competition: only the judge's calls at 8 and 12 seconds show.
  readonly countdown = signal(localStorage.getItem(COUNTDOWN_KEY) !== 'off');
  readonly scrambles = signal<ScrambleMode>(storedScrambleMode());
  readonly cubeView = signal<CubeViewMode>(
    localStorage.getItem(CUBE_VIEW_KEY) === '3d' ? '3d' : 'flat',
  );
  // A connected cube starts and stops the timer, with no key to press.
  readonly cubeTimer = signal(localStorage.getItem(CUBE_TIMER_KEY) === 'on');
  // Off for a phone fixed on its side: every page stays, with its menus.
  readonly landscapeTimer = signal(localStorage.getItem(LANDSCAPE_TIMER_KEY) !== 'off');

  constructor() {
    effect(() => localStorage.setItem(TIME_ENTRY_KEY, this.timeEntry()));
    effect(() => localStorage.setItem(INSPECTION_KEY, this.inspection() ? 'on' : 'off'));
    effect(() => localStorage.setItem(COUNTDOWN_KEY, this.countdown() ? 'on' : 'off'));
    effect(() => localStorage.setItem(SCRAMBLES_KEY, this.scrambles()));
    effect(() => localStorage.setItem(CUBE_VIEW_KEY, this.cubeView()));
    effect(() => localStorage.setItem(CUBE_TIMER_KEY, this.cubeTimer() ? 'on' : 'off'));
    effect(() => localStorage.setItem(LANDSCAPE_TIMER_KEY, this.landscapeTimer() ? 'on' : 'off'));
  }
}

function storedScrambleMode(): ScrambleMode {
  const stored = localStorage.getItem(SCRAMBLES_KEY);

  return SCRAMBLE_MODES.find((mode) => mode === stored) ?? 'generated';
}
