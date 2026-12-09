// The island, in metres. A model is [name, x, y, z, turn, scale]; scale is 4 when left out. A lamp is [x, z, height].
export const SITE = [
  ['landingpad_large', -28.5, 0, 16], ['lander_A', -28.5, 2, 16, .7], ['cargo_A', -21.5, 0, 12.5, .3], ['cargo_A_packed', -18.2, 0, 14, -.35], ['containers_B', -22.5, 0, 23.5, .5],
  ['structure_low', -9, 0, 11.5, .2], ['roofmodule_cargo_A', -9, 4.3, 11.5, .2],
  ['structure_tall', 11, 0, 17], ['roofmodule_solarpanels', 11, 8.3, 17, .4], ['windturbine_tall', 18.5, 2, 21, -.6],
  ['solarpanel', 3.5, 0, 17.5, .5], ['solarpanel', 4.2, 0, 13.6, .3], ['solarpanel', 1, 0, 15.2, .6],
  ['cargo_A_stacked', 24.5, 0, 14.5, .1], ['cargo_B_stacked', 29, 0, 17, -.1], ['cargo_A_stacked', 31, 0, 11.5, .2], ['cargo_B_stacked', 26.5, 0, 9.5], ['cargo_A_stacked', 32.5, 0, 22, .3],
  ['cargo_B', 27.5, 0, 22.5, .4], ['cargo_A_packed', 22.5, 0, 9, -.3], ['containers_A', 28.5, 0, 13, .2], ['containers_C', 24, 0, 18.5, 1], ['containers_D', 30, 0, 20, -.4],
  ['cargodepot_A', 30.5, 0, 2.5, -Math.PI / 2],
  ['basemodule_garage', 15, 0, 2.5], ['roofmodule_cargo_C', 15, 4.2, 2.5, .3], ['spacetruck', 21.5, .4, 8.5, 2.3, 5], ['spacetruck_trailer', 23.6, .5, 5.2, 2.6, 5],
  ['basemodule_E', -12, 0, -2.5, Math.PI / 2], ['tunnel_straight_A', -20, 0, -2.5], ['basemodule_B', -28, 0, -2.5, -Math.PI / 2], ['roofmodule_solarpanels', -28, 4.3, -2.5, .8],
  ['structure_low', 16, 4, -24], ['roofmodule_cargo_A', 16, 8.3, -24],
  ['rocks_B', 8.5, 4, -25.5, .4, 3.4], ['rocks_A', 22, 4, -14.5, 1.2], ['rock_A', 12.5, 4, -14.2, .3], ['rock_B', 15.5, 4, -15.5, 2, 3], ['rock_A', 18, 4, -19.2, 1.1, 3],
  ['rock_B', 9.5, 4, -21.5, .7, 2.6], ['rock_A', 20.5, 4, -21.8, 2.6, 2.4],
  ['structure_tall', 30.5, 4, -21.5], ['basemodule_D', 30.5, 12, -21.5, -.5],
  ['rocks_A', -32.5, 0, 4, .5], ['rocks_B', -32, 0, -27, 1, 3.6], ['rock_B', 33, 0, 26, 2], ['rocks_A', 2, 0, -1.5, 2.2, 3], ['rock_A', -34, 0, 26, .2], ['rock_B', 6, 0, 11, 1.4, 2.6], ['rocks_A', 34, 0, -6, 1.7, 3],
  ['windturbine_tall', -33, 2, 25.5, .5], ['windturbine_tall', 34, 6, -27, -.9],
];
export const LAMPS = [[-15.5, 16.5, 0], [-2, 18, 0], [20.5, 15, 0], [19.5, 12.5, 0], [-7.2, 3.6, 0], [-17, 4, 0], [22.5, -24.5, 4]];
export const NAMES = [...new Set([...SITE.map(m => m[0]), 'lights', 'terrain_low', 'terrain_tall'])];

export const TILE = 8, COLS = 9, ROWS = 7, X0 = -COLS * TILE / 2, Z0 = -ROWS * TILE / 2;
export const MESA = { x: 4, z: -12, rise: 4 };

// The mesa is the 4 m high ground east of x = 4 and north of z = -12; the ramp up to it runs over x from -4 to 4.
export const groundY = (x, z) => (z >= MESA.z ? 0 : MESA.rise * Math.max(0, Math.min(1, (x - (MESA.x - TILE)) / TILE)));
