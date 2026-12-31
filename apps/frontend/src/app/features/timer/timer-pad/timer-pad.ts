import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SolvesService } from '../../../shared/solves/solves.service';
import {
  formatCentiseconds,
  formatResult,
  formatSolve,
  resultOf,
} from '../../../shared/solves/solve-time';
import { TOUCH_SCREEN } from '../../../core/touch-screen';
import { InspectionView, inspectionView } from '../inspection-view';
import { TimerClock } from '../timer-clock.service';
import { TimerInput } from '../timer-input.service';
import { TimerState } from '../timer-machine';
import { TimerSettingsService } from '../../../core/timer-settings.service';
import { Penalty } from '../../../shared/solves/solve';

const ANNOUNCEMENTS: Record<Penalty, string> = {
  none: 'timer.announce.time',
  '+2': 'timer.announce.plusTwo',
  DNF: 'timer.announce.dnf',
};

// The time, and the inspection countdown: held, tapped or clicked to drive the timer.
@Component({
  selector: 'app-timer-pad',
  imports: [TranslocoPipe],
  templateUrl: './timer-pad.html',
  styleUrl: './timer-pad.scss',
})
export class TimerPad {
  protected readonly clock = inject(TimerClock);
  protected readonly input = inject(TimerInput);
  protected readonly settings = inject(TimerSettingsService);
  private readonly solves = inject(SolvesService);

  private readonly touch = inject(TOUCH_SCREEN);
  // The words change with the colour once the timer is ready.
  protected readonly hint = computed(() =>
    this.clock.armed() ? 'timer.hint.release' : `timer.hint.${this.touch ? 'touch' : 'keys'}`,
  );

  protected readonly display = computed(() => this.displayOf(this.clock.state(), this.clock.now()));
  protected readonly inspection = computed<InspectionView | null>(() => {
    const state = this.clock.state();

    return state.phase === 'inspecting'
      ? inspectionView(this.clock.now() - state.inspectionStart, this.settings.countdown())
      : null;
  });

  // Read once at the stop: the running time has role="timer", which says nothing.
  protected readonly announcement = computed(
    () => {
      const state = this.clock.state();

      return state.phase === 'stopped'
        ? {
            key: ANNOUNCEMENTS[state.penalty],
            time: formatCentiseconds(Math.floor(state.timeMs / 10)),
          }
        : null;
    },
    { equal: (a, b) => a?.key === b?.key && a?.time === b?.time },
  );

  private displayOf(state: TimerState, now: number): string {
    switch (state.phase) {
      case 'idle':
      case 'holding':
        return formatCentiseconds(0);
      case 'inspecting': {
        const view = inspectionView(now - state.inspectionStart, this.settings.countdown());
        if (view.stage === 'dnf') {
          return 'DNF';
        }
        if (view.stage === 'plus-two') {
          return '+2';
        }

        return view.secondsLeft === null ? '' : String(view.secondsLeft);
      }
      case 'running':
        return formatCentiseconds(Math.floor(Math.max(0, now - state.startedAt) / 10));
      case 'stopped': {
        // Once stored, the solve may have got a penalty since the stop.
        const latest = this.solves.solves()[0];
        if (latest?.timeMs === state.timeMs) {
          return formatSolve(latest);
        }

        return (
          formatResult(resultOf(state.timeMs, state.penalty)) + (state.penalty === '+2' ? '+' : '')
        );
      }
    }
  }
}
