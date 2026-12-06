import { mountStage } from '../../assets/stage/stage.js';
import { makeRoom } from '../../games/maze/lesson-room.js';
import { makeCorridor } from './corridor-view.js';
import { makeChestRoom } from './chest-view.js';
import { makeMapView } from './map-view.js';
import { makeRoomView } from './room-view.js';
import { ROOMS } from './rooms.js';

export { arrowSvg } from './room-view.js';
export { still } from './iso.js';
export { PAY_ICONS, chartInner, VB } from './score-art.js';
export { cardsHtml } from './chest-pad.js';
export { roomSvg } from './room-svg.js';

// The view interface: mountStage calls makeView(canvas) and drives what comes back. Every view offers
//   resize(), setPad(top, bottom, right), setFlat(on), wait(ms), reset()
// and has two hooks the stage assigns, onTap(what) and onLand(move, { x, y, gain }). setFlat opens the map view in a grid room and does nothing elsewhere.
// Each view also keeps its own verbs, and a new renderer for a room kind offers the same ones:
//   corridor: scene, place, walk, tween
//   chests:   lit, walkTo, open, flick, at
//   grid:     state, set, walk
//   map:      set (room cards of the temple map; a chip press reaches onTap)
// tests/world-rules.test.js checks the five functions and the two hooks for every room in rooms.js.
export const STOPS = ['The corridor', 'The chest room', 'The tiled chamber', 'The great hall', 'The hall without the rulebook', 'The cavern', 'The map room', 'The mosaic room', 'The stairs out'];

export const VIEWS = {
  corridor: () => makeCorridor,
  chests: () => makeChestRoom,
  grid: (room, alt) => makeRoomView(makeRoom(room.rows), alt),
  map: () => makeMapView,
};

export const mount = (root, build, roomName, alt) => {
  const room = ROOMS[roomName];
  mountStage(root, build, { where: 'the temple', stops: STOPS, makeView: VIEWS[room.view](room, alt) });
};
