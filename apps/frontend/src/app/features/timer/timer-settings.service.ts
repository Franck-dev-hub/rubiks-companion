import { Injectable, effect, signal } from '@angular/core';

export type ScrambleMode = 'generated' | 'typed' | 'none';

export const SCRAMBLE_MODES: readonly ScrambleMode[] = ['generated', 'typed', 'none'];

const INSPECTION_KEY = 'rubiks-companion.inspection';
const COUNTDOWN_KEY = 'rubiks-companion.inspection-countdown';
const SCRAMBLES_KEY = 'rubiks-companion.scrambles';

// The timer options, kept on this device.
@Injectable({ providedIn: 'root' })
export class TimerSettingsService {
  readonly inspection = signal(localStorage.getItem(INSPECTION_KEY) === 'on');
  // Off as in competition: only the judge's calls at 8 and 12 seconds show.
  readonly countdown = signal(localStorage.getItem(COUNTDOWN_KEY) !== 'off');
  readonly scrambles = signal<ScrambleMode>(storedScrambleMode());

  constructor() {
    effect(() => localStorage.setItem(INSPECTION_KEY, this.inspection() ? 'on' : 'off'));
    effect(() => localStorage.setItem(COUNTDOWN_KEY, this.countdown() ? 'on' : 'off'));
    effect(() => localStorage.setItem(SCRAMBLES_KEY, this.scrambles()));
  }
}

function storedScrambleMode(): ScrambleMode {
  const stored = localStorage.getItem(SCRAMBLES_KEY);

  return SCRAMBLE_MODES.find((mode) => mode === stored) ?? 'generated';
}
