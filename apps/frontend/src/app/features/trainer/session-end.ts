import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { formatCentiseconds } from '../../shared/solves/solve-time';
import { CaseNames } from './case-names.service';
import { CasePicture } from './case-picture';
import { SessionItem } from './training-session.service';

export interface CaseResult extends SessionItem {
  // Right, and within the target.
  passed: boolean;
  // Null when failed: the time means nothing.
  timeMs: number | null;
  previousMs: number | null;
}

// What the session gave, then the way to go on.
@Component({
  selector: 'app-session-end',
  imports: [AppLinkPipe, CasePicture, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-end.html',
  styleUrl: './session-end.scss',
})
export class SessionEnd {
  readonly results = input.required<readonly CaseResult[]>();
  readonly more = input.required<number>();
  readonly goOn = output<void>();

  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly passed = computed(() => this.results().filter((each) => each.passed));
  protected readonly toRework = computed(() => this.results().filter((each) => !each.passed));
  protected readonly average = computed(() => {
    const times = this.results().flatMap(({ timeMs }) => (timeMs === null ? [] : [timeMs]));

    return time(times.length === 0 ? null : mean(times));
  });
  // Over the cases timed both times: a new case would skew it.
  protected readonly change = computed(() => {
    const gaps = this.results().flatMap(({ timeMs, previousMs }) =>
      timeMs === null || previousMs === null ? [] : [timeMs - previousMs],
    );
    if (gaps.length === 0) {
      return null;
    }
    const gap = mean(gaps);
    const shown = time(Math.abs(gap));

    return { way: shown === '0.00' ? 'same' : gap < 0 ? 'faster' : 'slower', time: shown };
  });
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function time(ms: number | null): string {
  return ms === null ? '-' : formatCentiseconds(Math.floor(ms / 10));
}
