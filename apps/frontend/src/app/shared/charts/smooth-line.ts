export interface Place {
  x: number;
  y: number;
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
