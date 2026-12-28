export interface Place {
  x: number;
  y: number;
}

// The height of the line at a few places: the mean of all the points, the closer ones weighing more, on a bell curve.
export function gaussian(points: readonly Place[], spread: number, gap: number): Place[] {
  // Thousands of points stand on a few hundred pixels: those of one pixel count together.
  const columns = new Map<number, { sum: number; count: number }>();
  for (const { x, y } of points) {
    const column = columns.get(Math.round(x)) ?? { sum: 0, count: 0 };
    column.sum += y;
    column.count += 1;
    columns.set(Math.round(x), column);
  }
  const all = [...columns].sort(([a], [b]) => a - b);
  const last = all.length - 1;
  const kept: number[] = [];
  all.forEach(([x], index) => {
    if (
      index === 0 ||
      index === last ||
      (x - kept[kept.length - 1] >= gap && all[last][0] - x >= gap)
    ) {
      kept.push(x);
    }
  });

  return kept.map((x) => {
    let [sum, weights] = [0, 0];
    for (const [at, column] of all) {
      const weight = column.count * Math.exp(-((at - x) ** 2) / (2 * spread ** 2));
      sum += weight * (column.sum / column.count);
      weights += weight;
    }

    return { x, y: sum / weights };
  });
}

// Bends the line until it goes through the anchors, less and less away from them.
export function through(
  line: readonly Place[],
  anchors: readonly Place[],
  spread: number,
  gap: number,
): Place[] {
  if (line.length === 0 || anchors.length === 0) {
    return [...line];
  }
  const pulls = anchors.map(({ x, y }) => ({ x, by: y - heightAt(line, x) }));
  const pullAt = (x: number): number => {
    const next = pulls.findIndex((pull) => pull.x > x);
    const [before, after] = [pulls[next === -1 ? pulls.length - 1 : next - 1], pulls[next]];
    const share = before && after ? (x - before.x) / (after.x - before.x) : before ? 0 : 1;
    const fade = (pull: { x: number }): number =>
      Math.exp(-((pull.x - x) ** 2) / (2 * spread ** 2));

    return (
      (before ? (1 - share) * before.by * fade(before) : 0) +
      (after ? share * after.by * fade(after) : 0)
    );
  };

  return [
    ...anchors,
    ...line
      .filter(({ x }) => anchors.every((anchor) => Math.abs(anchor.x - x) >= gap))
      .map(({ x, y }) => ({ x, y: y + pullAt(x) })),
  ].sort((a, b) => a.x - b.x);
}

function heightAt(line: readonly Place[], x: number): number {
  const next = line.findIndex((place) => place.x >= x);
  if (next <= 0) {
    return line[next === 0 ? 0 : line.length - 1].y;
  }
  const [from, to] = [line[next - 1], line[next]];

  return from.y + ((x - from.x) / (to.x - from.x)) * (to.y - from.y);
}

// A curve through every place, that never rises above or falls below its two neighbours (Fritsch-Carlson).
export function smoothPath(places: readonly Place[]): string {
  if (places.length === 0) {
    return '';
  }
  const slopes = places.slice(1).map((to, index) => {
    const from = places[index];

    return (to.y - from.y) / (to.x - from.x);
  });
  const tangents = places.map((_, index) => {
    const [before, after] = [slopes[index - 1], slopes[index]];
    if (before === undefined || after === undefined) {
      return before ?? after ?? 0;
    }

    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  const text = (value: number): string => `${Math.round(value * 10) / 10}`;

  return places
    .map((to, index) => {
      if (index === 0) {
        return `M${text(to.x)} ${text(to.y)}`;
      }
      const from = places[index - 1];
      const third = (to.x - from.x) / 3;

      return `C${[
        from.x + third,
        from.y + third * tangents[index - 1],
        to.x - third,
        to.y - third * tangents[index],
        to.x,
        to.y,
      ]
        .map(text)
        .join(' ')}`;
    })
    .join('');
}
