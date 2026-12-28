import { TestBed } from '@angular/core/testing';
import { NOW } from '../../core/clock';
import { DAY, StatsPeriod, isWithin } from './stats-period.service';

const NOON = new Date(2026, 5, 15, 12).getTime();

describe('StatsPeriod', () => {
  function create(): StatsPeriod {
    TestBed.configureTestingModule({ providers: [{ provide: NOW, useValue: () => NOON }] });

    return TestBed.inject(StatsPeriod);
  }

  it('counts a preset back from now', () => {
    const period = create();
    expect(isWithin(period.range(), 0)).toBe(true);

    period.period.set('week');
    expect(isWithin(period.range(), NOON - 6 * DAY)).toBe(true);
    expect(isWithin(period.range(), NOON - 8 * DAY)).toBe(false);
  });

  it('counts both days of the two dates', () => {
    const period = create();
    period.showDates('2024-01-03', '2024-02-10');

    const within = (...date: [number, number, number, number]) =>
      isWithin(period.range(), new Date(...date).getTime());
    expect(within(2024, 0, 3, 0)).toBe(true);
    expect(within(2024, 1, 10, 23)).toBe(true);
    expect(within(2024, 1, 11, 0)).toBe(false);
  });

  it('takes a cleared date for no limit', () => {
    const period = create();
    period.showDates('', '2026-06-15');

    expect(isWithin(period.range(), 0)).toBe(true);
    expect(isWithin(period.range(), NOON + DAY)).toBe(false);
  });

  it('puts two dates typed the wrong way round in order, and keeps the fields as typed', () => {
    const period = create();
    period.showDates('2024-02-10', '2024-01-03');

    expect([period.from(), period.to()]).toEqual(['2024-02-10', '2024-01-03']);
    expect(period.inOrder()).toEqual({ from: '2024-01-03', to: '2024-02-10' });
    expect(isWithin(period.range(), new Date(2024, 0, 20).getTime())).toBe(true);
  });
});
