import { world as temple } from '../../worlds/temple/map/world.js';

const WORLDS = { temple };

export const worldOf = track => WORLDS[track.world];
