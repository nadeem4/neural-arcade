// Every room of the temple, by name. `view` picks the drawing: a corridor, the chest room, a tiled grid or the map of room cards.
// In a grid, . is floor, S the start, T a big chest, N a small chest, P a pit, # a pillar no one can enter and g painted floor.
const CORRIDOR_ROWS = ['......P..', 'S..P....T'];
const flat = CORRIDOR_ROWS.join('');

export const ROOMS = {
  corridor: {
    view: 'corridor',
    rows: CORRIDOR_ROWS,
    nR: CORRIDOR_ROWS.length,
    nC: CORRIDOR_ROWS[0].length,
    start: flat.indexOf('S'),
    door: flat.indexOf('T'),
    pits: [...flat].flatMap((c, s) => (c === 'P' ? [s] : [])),
    steps: [['Up', -1, 0], ['Down', 1, 0], ['Left', 0, -1], ['Right', 0, 1]],
  },
  'chest-room': { view: 'chests', nR: 3, nC: 5, names: ['Left', 'Middle', 'Right'] },
  chamber: { view: 'grid', rows: ['...T', 'N...', '....', 'S..P'] },
  hall: { view: 'grid', rows: ['......', '......', '......', '......', 'S....T', '.PPPP.'] },
  cavern: { view: 'grid', rows: ['S...........', '............', '............', '.....P....P.', '...P........', '...........P', '.....P......', '......P.....', '.........P..', '....P.......', '......P.....', '...........T'] },
  stairs: { view: 'map' },
  mosaic: { view: 'grid', rows: ['.......', '.#####.', 'SgggggT'] },
};
