import { mountStage } from '../../assets/stage/stage.js';
import { BANK } from './sound.js';
import { flatLessons, lessonById } from '../../assets/tracks/model.js';
import { linkLessons } from '../../assets/tracks/links.js';
import { makeRoom } from '../../games/maze/lesson-room.js';
import { makeCorridor } from './corridor-view.js';
import { makeChestRoom } from './chest-view.js';
import { makeMapView } from './map-view.js';
import { makeRoomView } from './room-view.js';
import { whenLoaded } from './lens.js';
import { ROOMS } from './rooms.js';
import { STOPS, stopOf } from './stops.js';

export { STOPS };
export { arrowSvg } from './room-view.js';
export { still } from './iso.js';
export { PAY_ICONS, chartInner, VB } from './score-art.js';
export { cardsHtml } from './chest-pad.js';
export { roomSvg } from './room-svg.js';

// The view interface: mountStage calls makeView(canvas, glCanvas) and drives what comes back (glCanvas is the canvas behind it, for the temple scene). Every view offers
//   resize(), setPad(top, bottom, right), setFlat(on), wait(ms), reset()
// and has two hooks the stage assigns, onTap(what) and onLand(move, { x, y, gain }). setFlat shows the flat 2D room in place of the 3D one in the grid room, the corridor and the chest room and does nothing elsewhere.
// Each view also keeps its own verbs, and a new renderer for a room kind offers the same ones:
//   corridor: scene, place, walk, tween, turn (as the grid's, there only where WebGL 2 draws the 3D corridor)
//   chests:   lit, walkTo, open, flick, at, turn (as the grid's, there only where WebGL 2 draws the 3D chest room)
//   grid:     state, set, walk, turn (the learner's sideways drag, in radians, there only where WebGL 2 draws the 3D room; the stage sends 0 when a scene starts)
//   map:      set (room cards of the temple map; a chip press reaches onTap)
// tests/world-rules.test.js checks the five functions and the two hooks for every room in rooms.js, and that the grid, the corridor and the chest room have turn only with WebGL 2 and a stop.

export const VIEWS = {
  corridor: (room, alt, stop) => (cv, gl) => makeCorridor(cv, gl, stop),
  chests: (room, alt, stop) => (cv, gl) => makeChestRoom(cv, gl, stop),
  grid: (room, alt, stop) => makeRoomView(makeRoom(room.rows), alt, stop),
  map: () => makeMapView,
};

// The map room (lessons 23 and 24) is drawn as a flat stone map, so it takes no 3D room behind it.
const MAP_ROOM = 7;

export const mount = (root, build, roomName, alt) => {
  const room = ROOMS[roomName];
  const id = document.body.dataset.lesson, self = lessonById(id);
  const at = stopOf(self?.n), stop = at === MAP_ROOM ? undefined : at;
  const inTrack = flatLessons().filter(l => l.trackId === self?.trackId);
  mountStage(root, build, { makeView: VIEWS[room.view](room, alt, stop), loaded: whenLoaded, sound: BANK, link: html => linkLessons(html, inTrack, id, '../') });
};
