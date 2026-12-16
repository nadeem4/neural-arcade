// The kit taxi's numbers, in metres. Pure, no three.js. scene-taxi.js draws the model; forward is +z, up is +y.
export const KIT_FIT = 1.27; // metres in the scene for one unit of the Kenney Car Kit's models: puts the taxi's body at the 1.9 m width walls.js keeps clear
export const WHEEL_RADIUS = 0.3 * KIT_FIT; // the kit's wheels have a radius of 0.3
export const WHEELBASE = 1.52 * KIT_FIT; // front axle to rear axle: the kit taxi's wheels sit at z = 0.76 and -0.76
const MAX_STEER = 0.6; // radians, about 34 degrees

// The wheel spin (radians) after the car has driven `distance` metres.
export const wheelAngle = (distance) => distance / WHEEL_RADIUS;
// The front wheel turn (radians) for a path curvature (1/m, positive when the heading increases). Bicycle model, capped.
export function steerAngle(curvature) {
  if (!Number.isFinite(curvature) || curvature === 0) return 0;
  return Math.max(-MAX_STEER, Math.min(MAX_STEER, Math.atan(WHEELBASE * curvature)));
}
