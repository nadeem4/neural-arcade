import { mountStage } from '../../assets/stage/stage.js';
import { makeRoom } from '../../games/maze/lesson-room.js';
import { makeCorridor } from './corridor-view.js';
import { makeChestRoom } from './chest-view.js';
import { makeRoomView } from './room-view.js';
import { ROOMS } from './rooms.js';

export { arrowSvg } from './room-view.js';
export { still } from './iso.js';
export { cardsHtml } from './chest-pad.js';

export const NAME = 'The Sunken Temple';
export const STOPS = ['The corridor', 'The chest room', 'The tiled chamber', 'The great hall', 'The hall without the rulebook', 'The cavern'];

const VIEWS = {
  corridor: () => makeCorridor,
  chests: () => makeChestRoom,
  grid: (room, alt) => makeRoomView(makeRoom(room.rows), alt),
};

export const mount = (root, build, roomName, alt) => {
  const room = ROOMS[roomName];
  mountStage(root, build, { where: 'the temple', stops: STOPS, makeView: VIEWS[room.view](room, alt) });
};
