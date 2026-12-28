export type Axis = 'x' | 'y' | 'z';

// The layers a move turns, by their place along its axis, and its quarter turns as CSS counts them.
export interface LayerTurn {
  axis: Axis;
  layers: readonly number[];
  quarters: number;
}

// CSS's y axis points down: a clockwise R or F turns forwards, a clockwise U backwards.
const BASES: Record<string, LayerTurn> = {
  R: { axis: 'x', layers: [1], quarters: 1 },
  L: { axis: 'x', layers: [-1], quarters: -1 },
  M: { axis: 'x', layers: [0], quarters: -1 },
  U: { axis: 'y', layers: [1], quarters: -1 },
  D: { axis: 'y', layers: [-1], quarters: 1 },
  E: { axis: 'y', layers: [0], quarters: 1 },
  F: { axis: 'z', layers: [1], quarters: 1 },
  B: { axis: 'z', layers: [-1], quarters: -1 },
  S: { axis: 'z', layers: [0], quarters: 1 },
  x: { axis: 'x', layers: [-1, 0, 1], quarters: 1 },
  y: { axis: 'y', layers: [-1, 0, 1], quarters: -1 },
  z: { axis: 'z', layers: [-1, 0, 1], quarters: 1 },
};

export function layerTurn(move: string): LayerTurn {
  const letter = move[0];
  const wide = 'rludfb'.includes(letter);
  const base = BASES[wide ? letter.toUpperCase() : letter];
  if (base === undefined) {
    throw new Error(`Not a move: ${move}`);
  }
  const amount = move.includes('2') ? 2 : move.endsWith("'") ? -1 : 1;

  return {
    axis: base.axis,
    layers: wide ? [...base.layers, 0] : base.layers,
    quarters: base.quarters * amount,
  };
}

export function reversed(turn: LayerTurn): LayerTurn {
  return { ...turn, quarters: -turn.quarters };
}
