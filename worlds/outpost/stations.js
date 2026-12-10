// The kit models of each station, indexed by stop. A model is [name, x, y, z, turn, scale]: metres on the floor, a turn in radians, and the scale (4 when left out).
// A lamp is [x, z] or [x, z, colour]. terrain_low is the ground under every station, so it is not listed here.
export const GROUND = 'terrain_low';

export const STATIONS = [
  {
    models: [['landingpad_large', -9.5, 0, -11.5], ['lander_A', -9.5, 2, -11.5, 0.7],
      ['cargo_A_packed', -5.2, 0, -3.4, -0.35], ['cargo_A', 5.6, 0, -4, 0.3], ['cargo_B', 8.3, 0, -3.2, -0.2], ['containers_B', 2.2, 0, -5.6, 0.5],
      ['cargo_B_stacked', 10.5, 0, -11, 0.2], ['cargo_A_stacked', 14.2, 0, -9.5, -0.3],
      ['structure_low', 5.5, 0, -15, 0.2], ['roofmodule_cargo_A', 5.5, 4.3, -15, 0.2],
      ['rocks_B', 17, 0, -20, 0.4], ['rocks_A', -17, 0, -6, 1.2], ['rock_B', -2.6, 0, -6.5, 0.8], ['rock_A', 12, 0, -2.5, 2]],
    lamps: [[-13.5, -4.5], [3.4, -9.5]],
  },
  { models: [['structure_low', -9, 0, -9, 0.2], ['roofmodule_cargo_A', -9, 4.3, -9, 0.2]], lamps: [[7, -2.5]] },
  {
    models: [['structure_tall', 9, 0, -11, 0.3], ['roofmodule_solarpanels', 9, 8.3, -11, 0.3], ['windturbine_tall', -9.5, 0, -11, 0.5],
      ['solarpanel', 5.5, 0, -4.5, 0.4], ['solarpanel', -4.8, 0, -4, 0.5], ['solarpanel', 8.5, 0, -6, 0.3]],
    lamps: [],
  },
  {
    models: [['cargo_A_stacked', -5, 0, -5, 0.1], ['cargo_B_stacked', 6, 0, -6, -0.1], ['cargo_A_stacked', -8.5, 0, -3, 0.2], ['cargo_B_stacked', 9, 0, -3, 0],
      ['cargo_B', 3, 0, -4, 0.4], ['cargo_A_packed', -3, 0, -4.5, -0.3], ['containers_A', -1, 0, -8, 0.2], ['containers_C', 5, 0, -9.5, 1],
      ['containers_D', -6.5, 0, -8.5, -0.4], ['containers_B', 10.5, 0, -8, 0.3], ['cargodepot_A', 0, 0, -15, 0]],
    lamps: [[4.8, -2.6]],
  },
  {
    models: [['basemodule_garage', -8, 0, -7, 0.15], ['roofmodule_cargo_C', -8, 4.2, -7, 0.15], ['spacetruck', 8.5, 0.4, -8, 2.3, 5], ['spacetruck_trailer', 11, 0.5, -5.5, 2.6, 5],
      ['solarpanel', 0, 0, -6, 0.2]],
    lamps: [[-4.6, -3], [5.5, -5]],
  },
  {
    models: [['basemodule_E', 7, 0, -8, Math.PI / 2], ['tunnel_straight_A', -1, 0, -8], ['basemodule_B', -9, 0, -8, -Math.PI / 2], ['roofmodule_solarpanels', -9, 4.3, -8, 0.8]],
    lamps: [[3.8, -2.6, 0x58c6ff], [-4.6, -2.6, 0x58c6ff]],
  },
  { models: [], lamps: [] },
  {
    models: [['terrain_tall', -8, 0, -16], ['terrain_tall', 8, 0, -16],
      ['rocks_B', -9, 0, -6, 0.4, 3.4], ['rock_A', -5, 0, -3.6, 0.3, 4], ['rock_B', 7.5, 0, -4.2, 2, 3], ['rocks_A', 12, 0, -9, 1.2, 4],
      ['rock_A', 4, 0, -8, 1.1, 3], ['rock_B', -3, 0, -10.5, 0.7, 2.6], ['rocks_A', -8, 4, -16, 0.5, 3], ['rock_A', 8, 4, -17, 2.6, 2.4]],
    lamps: [],
  },
  { models: [['structure_tall', -10, 0, -10], ['basemodule_D', -10, 8, -10, -0.5], ['windturbine_tall', -16, 0, -18, 0.5]], lamps: [] },
];

export const LAMP = 'lights';
export const CRATE_MODEL = 'cargo_A_packed';
export const CART_MODEL = 'spacetruck';

export const modelsOf = stop => [GROUND, ...new Set([CRATE_MODEL, ...STATIONS[stop].models.map(m => m[0]), ...(STATIONS[stop].lamps.length ? [LAMP] : [])])];
