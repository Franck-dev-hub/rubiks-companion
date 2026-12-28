import { timeSince } from './time-since';

const DAY = 24 * 60 * 60 * 1000;

describe('timeSince', () => {
  it('counts in the unit that reads best', () => {
    const since = (days: number) => timeSince(0, days * DAY, 'en-GB');

    expect([0.01, 0.5, 13, 14, 119, 200, 800].map(since)).toEqual([
      '14 minutes ago',
      '12 hours ago',
      '13 days ago',
      '2 weeks ago',
      '17 weeks ago',
      '6 months ago',
      '2 years ago',
    ]);
  });
});
