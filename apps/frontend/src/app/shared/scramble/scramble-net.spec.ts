import { facesOf } from '../cubes/colour';
import { PUZZLES } from '../cubes/events';
import { scrambleNet } from './scramble-net';

// The 3x3x3 net's stickers of one face, read row by row from their place in the drawing.
async function faceRows(scramble: string, face: string): Promise<string[]> {
  const net = await scrambleNet('333', scramble);
  const solved = await scrambleNet('333', '');
  const places = [
    ...net!.svg.matchAll(
      /\sid="(\w+-l\d+-o\d+)"[^>]*transform="translate\(([\d.]+),\s*([\d.]+)\)"/g,
    ),
  ]
    .filter(([, id]) => solved!.faces[id] === face)
    .map(([, id, x, y]) => ({ id, x: Number(x), y: Number(y) }));
  // cubing.js stacks a centre once per orientation: one sticker per place is enough.
  const unique = [...new Map(places.map((place) => [`${place.x},${place.y}`, place])).values()];
  const rows = [...new Set(unique.map((place) => place.y))].sort((a, b) => a - b);

  return rows.map((y) =>
    unique
      .filter((place) => place.y === y)
      .sort((a, b) => a.x - b.x)
      .map((place) => net!.faces[place.id])
      .join(''),
  );
}

describe('scrambleNet', () => {
  it('turns the stickers as the moves do', async () => {
    expect(await faceRows('R', 'U')).toEqual(['UUF', 'UUF', 'UUF']);
    expect(await faceRows('F', 'U')).toEqual(['UUU', 'UUU', 'LLL']);
  });

  it('gives every sticker of each puzzle one of its faces, evenly on the regular ones', async () => {
    for (const puzzle of PUZZLES.filter((each) => each !== 'clock')) {
      const net = await scrambleNet(puzzle, '');
      const counts = new Map<string, number>();
      for (const face of Object.values(net!.faces)) {
        counts.set(face, (counts.get(face) ?? 0) + 1);
      }

      expect([...counts.keys()].sort(), puzzle).toEqual([...facesOf(puzzle)].sort());
      // A square-1's top and bottom hold fewer stickers than its sides.
      if (puzzle !== 'sq1') {
        expect(new Set(counts.values()).size, puzzle).toBe(1);
      }
    }
  }, 30_000);

  it('shows each square-1 piece in its own shape, and the rest of its slot empty', async () => {
    const net = await scrambleNet('sq1', '(1, 0) / (3, 3) /');
    const stickers = [...net!.svg.matchAll(/\sid="(WEDGES-l\d+-o\d+)"/g)].map(([, id]) => id);
    const empty = new Set(net!.empty);

    expect(stickers.filter((id) => net!.faces[id] === undefined && !empty.has(id))).toEqual([]);
    // An edge leaves three shapes of its slot empty, a half corner one.
    expect(empty.size).toBe(8 * 3 + 16);
  });

  it('draws no net for the clock', async () => {
    expect(await scrambleNet('clock', 'UR1+')).toBeNull();
  });
});
