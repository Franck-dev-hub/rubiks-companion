import { Injectable, computed, inject, signal } from '@angular/core';
import { NOW } from '../../core/clock';
import { midnight } from '../solves/practice-days';

export const DAY = 24 * 60 * 60 * 1000;
const DAYS: Record<string, number> = { day: 1, week: 7, month: 30, year: 365 };

export const PERIODS = [...Object.keys(DAYS), 'all'];

export interface Range {
  since: number;
  // Left out.
  until: number;
}

export function isWithin({ since, until }: Range, at: number): boolean {
  return at >= since && at < until;
}

// The period both tabs of the stats show.
@Injectable({ providedIn: 'root' })
export class StatsPeriod {
  private readonly now = inject(NOW);

  // A key of DAYS, 'all', or 'dates' for the two below.
  readonly period = signal('all');
  // 'YYYY-MM-DD', both days included, empty for no limit.
  readonly from = signal('');
  readonly to = signal('');

  // Two dates the wrong way round still mean the days between them. The fields keep them as typed.
  readonly inOrder = computed(() => {
    const [from, to] = [this.from(), this.to()];

    return from !== '' && to !== '' && from > to ? { from: to, to: from } : { from, to };
  });
  readonly range = computed<Range>(() => {
    if (this.period() !== 'dates') {
      return {
        since: this.now() - (DAYS[this.period()] ?? Infinity) * DAY,
        until: Infinity,
      };
    }

    const { from, to } = this.inOrder();

    return {
      since: from === '' ? -Infinity : startOf(from),
      until: to === '' ? Infinity : midnight(startOf(to), -1),
    };
  });
  // A preset runs up to now. The others stop at the last thing done: years without a solve would crush the rest.
  readonly runsToNow = computed(() => this.period() in DAYS);

  showDates(from: string, to: string): void {
    this.from.set(from);
    this.to.set(to);
    this.period.set('dates');
  }
}

export function startOf(day: string): number {
  return new Date(`${day}T00:00`).getTime();
}

export function dayOf(at: number): string {
  const date = new Date(at);
  const pad = (value: number): string => `${value}`.padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
