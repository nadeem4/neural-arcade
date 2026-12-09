import { world } from './world.js';

// foc: the point the camera looks at, az: the side it looks from.
export const VIEWS = [
  { foc: [-24, 2.5, 18], az: .75 }, { foc: [-8, 2, 19], az: .5 }, { foc: [11, 5, 18], az: .2 },
  { foc: [26, 2, 14], az: -.35 }, { foc: [15, 2, 4], az: .1 }, { foc: [-14, 3, -2], az: .55 },
  { foc: [-23, 1.5, -17], az: .7 }, { foc: [15, 6, -21], az: .25 }, { foc: [29, 10, -21], az: -.3 },
];

// Where the path bends on its way to a station.
const BENDS = { 6: [[-5.6, -11]], 7: [[-6.5, -20], [6, -20]] };

// [x, z, station], or station -1 for a bend. The robot drives it from one end to the other.
export const ROUTE = world.stops.flatMap((_, i) => [...(BENDS[i] ?? []).map(p => [...p, -1]), [...world.at(i), i]]);

// The route points to drive through, in order, to go from point `from` to point `to`.
export const routeOf = stop => ROUTE.findIndex(p => p[2] === stop);
export const leg = (from, to) => Array.from({ length: Math.abs(to - from) }, (_, k) => from + Math.sign(to - from) * (k + 1));

export const wears = done => ({ arm: done.includes('arm-kinematics'), camera: done.includes('camera-to-action') });
