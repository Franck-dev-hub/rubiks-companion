import { parseCsTimer } from './cstimer';

// A made-up export, shaped as csTimer writes it.
function exportOf(sessionData: unknown, sessions: Record<string, unknown>): string {
  return JSON.stringify({ ...sessions, properties: { sessionData } });
}

describe('parseCsTimer', () => {
  it('reads each session with its event and solves', () => {
    const text = exportOf(
      JSON.stringify({
        '1': { name: 'Blue cube', opt: {} },
        '2': { name: 'Small one', opt: { scrType: '222so' } },
      }),
      {
        session1: [
          [[0, 9_870], "R U R' U'", '', 1_700_000_000],
          [[2000, 11_200], 'F2 B2', 'nice', 1_700_000_100],
        ],
        session2: [[[-1, 4_300], "R U2 F'", '', 1_700_000_200]],
      },
    );

    expect(parseCsTimer(text)).toEqual([
      {
        name: 'Blue cube',
        event: '333',
        solves: [
          { timeMs: 9_870, penalty: 'none', scramble: "R U R' U'", date: 1_700_000_000_000 },
          { timeMs: 11_200, penalty: '+2', scramble: 'F2 B2', date: 1_700_000_100_000 },
        ],
      },
      {
        name: 'Small one',
        event: '222',
        solves: [{ timeMs: 4_300, penalty: 'DNF', scramble: "R U2 F'", date: 1_700_000_200_000 }],
      },
    ]);
  });

  it('marks a trainer as no event, and leaves out empty sessions', () => {
    const text = exportOf(
      { '1': { name: 'Last layer', opt: { scrType: 'pll' } }, '2': { name: 'Unused' } },
      { session1: [[[0, 2_000], 'R U', '', 1_700_000_000]], session2: [] },
    );

    expect(parseCsTimer(text)?.map(({ name, event }) => ({ name, event }))).toEqual([
      { name: 'Last layer', event: null },
    ]);
  });

  it('names an unnamed session by its number, in csTimer order', () => {
    const text = exportOf(
      { '10': {}, '2': { name: ' ' } },
      {
        session10: [[[0, 1_000], 'R', '', 1]],
        session2: [[[0, 1_000], 'U', '', 1]],
      },
    );

    expect(parseCsTimer(text)?.map((session) => session.name)).toEqual(['2', '10']);
  });

  it('skips a malformed solve', () => {
    const text = exportOf({ '1': {} }, { session1: [[[0, 1_000], 'R', '', 1], ['bad'], 42] });

    expect(parseCsTimer(text)?.[0].solves.length).toBe(1);
  });

  it('refuses a file that is not a csTimer export', () => {
    expect(parseCsTimer('not json')).toBeNull();
    expect(parseCsTimer('{"solves": []}')).toBeNull();
    expect(parseCsTimer('[1, 2]')).toBeNull();
  });
});
