import { world as temple } from '../../worlds/temple/map/world.js';
import { world as outpost } from '../../worlds/outpost/map/world.js';

const WORLDS = { temple, outpost };

export const worldOf = track => WORLDS[track.world];
