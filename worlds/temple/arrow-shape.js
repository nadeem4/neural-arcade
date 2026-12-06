// One odds arrow, as thick and long as its probability, in tile units: u along the move, v across it.
export const oddsArrow = p => {
  const len = .16 + p * .3, half = .035 + p * .1, neck = Math.max(len - .1, .02), wing = half + .04;
  return [[.04, -half], [.04 + neck, -half], [.04 + neck, -wing], [.04 + len, 0], [.04 + neck, wing], [.04 + neck, half], [.04, half]];
};

// Turns a shape to point along [dr, dc] and returns its [row, column] offsets from the tile centre.
export const place = (shape, [dr, dc]) => shape.map(([u, v]) => [dr * u - dc * v, dc * u + dr * v]);

export const arrowFill = p => `rgba(255,240,210,${(.3 + p * .7).toFixed(2)})`;
