// three.js glue for the taxi: the Kenney Car Kit taxi (a body and four wheels that spin, the front pair steering), two brake lamps
// drawn on its rear and a soft contact shadow. The models come from car-kit.js; geometry is shared by every car a maker makes.
import * as THREE from '../../assets/vendor/three/three.module.min.js';
import { wheelAngle, steerAngle, KIT_FIT } from './taxi-model.js';
import { ENV_INTENSITY } from './scene-look.js';
import { ROAD_Y, MARK_Y } from './scene-math.js';
import { createGlow, brakeGlow } from './glow.js';

const BRAKE_ON = '#FF4A3A', BRAKE_OFF = '#6A1818'; // a dim dark red at rest, a bright hot red when braking
export const TAXI_SCALE = 1.5; // metres to scene units: the 3.5 m kit taxi becomes a car about 5.2 scene units long, under half a 12 m tile
export const TAXI_Y = ROAD_Y;  // the tyres rest on the road surface
export const SHADOW_Y = MARK_Y + 0.1; // the shadow's height in the scene: just above the lane marks, so neither hides it
const LAMP_X = 0.415, LAMP_Y = 0.65, LAMP_Z = -1.36; // the kit taxi's painted tail lamps, in model units (just proud of the rear face)

// Two flat red rectangles facing backwards, one mesh.
function brakeLampGeometry() {
  const lamp = (x) => new THREE.Shape([[x - 0.135, LAMP_Y - 0.07], [x + 0.135, LAMP_Y - 0.07], [x + 0.135, LAMP_Y + 0.07], [x - 0.135, LAMP_Y + 0.07]].map(([a, b]) => new THREE.Vector2(a, b)));
  return new THREE.ShapeGeometry([lamp(-LAMP_X), lamp(LAMP_X)]).rotateY(Math.PI).translate(0, 0, LAMP_Z);
}

// A soft dark oval under the car: a radial gradient on a flat plane, so the car sits on the road instead of hovering.
function shadowMaterial() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), grad = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = grad; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false });
}

// kit: { taxi } from car-kit.js. tint: { body } paints a second car (the kit's yellow times that colour).
export function createTaxiMaker(kit, tint = null, { glow = false } = {}) {
  const body = kit.taxi.getObjectByName('body');
  const wheelNodes = kit.taxi.children.filter((o) => o.name.startsWith('wheel'));
  const mat = body.material.clone();
  mat.emissiveMap = mat.map; mat.emissive.set('#ffffff'); mat.emissiveIntensity = 0.1; mat.envMapIntensity = ENV_INTENSITY; // lit a little from within, as the old taxi was, so the paint holds at dusk
  if (tint) mat.color.set(tint.body);
  const brakeMat = new THREE.MeshBasicMaterial({ color: BRAKE_OFF, toneMapped: false });
  const brakeGeo = brakeLampGeometry();
  const shadowMat = shadowMaterial(), shadowGeo = new THREE.PlaneGeometry(2.8, 4.8);
  let brakeDots = null, braking = null; // bloom (high tier): a red dot over each brake lamp of the last car made, lit while braking
  let wheels = []; // { steer: Group | null, spin: Group } for the last car made
  return {
    // A group at the origin; `setBraking(on)` lights both brake lamps, `setPose(distance, curvature)` spins the wheels and
    // steers the front pair. The geometry is the maker's, freed by dispose.
    make() {
      const g = new THREE.Group(), car = new THREE.Group();
      car.scale.setScalar(KIT_FIT);
      const hull = new THREE.Mesh(body.geometry, mat);
      hull.position.copy(body.position);
      car.add(hull, new THREE.Mesh(brakeGeo, brakeMat));
      wheels = wheelNodes.map((node) => {
        const steer = new THREE.Group(), spin = new THREE.Group();
        node.geometry.computeBoundingBox(); // the kit's wheel mesh is not centred across the car, so the steer pivot goes to its centre
        const cx = node.geometry.boundingBox.getCenter(new THREE.Vector3()).x, tyre = new THREE.Mesh(node.geometry, mat);
        steer.position.set(node.position.x + cx, node.position.y, node.position.z); tyre.position.x = -cx;
        spin.add(tyre); steer.add(spin); car.add(steer);
        return { steer: node.name.includes('front') ? steer : null, spin };
      });
      if (glow) {
        brakeDots?.dispose();
        brakeDots = createGlow([-LAMP_X, LAMP_X].map((x) => ({ x, y: LAMP_Y, z: LAMP_Z, r: 0, g: 0, b: 0 })), { size: 2.2 });
        car.add(brakeDots.points); braking = null;
      }
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = (SHADOW_Y - TAXI_Y) / TAXI_SCALE; shadow.renderOrder = 2; shadow.userData.flat = true; // flat: casts no shadow itself
      g.add(car, shadow);
      g.scale.setScalar(TAXI_SCALE);
      return g;
    },
    setBraking(on) {
      brakeMat.color.set(on ? BRAKE_ON : BRAKE_OFF);
      if (brakeDots && braking !== on) { braking = on; const k = brakeGlow(on); for (let i = 0; i < brakeDots.colours.length / 3; i++) brakeDots.setColour(i, k, k * 0.25, k * 0.2); }
    },
    setPose(distance, curvature) {
      const spin = wheelAngle(distance ?? 0), steer = steerAngle(curvature ?? 0);
      for (const w of wheels) { w.spin.rotation.x = spin; if (w.steer) w.steer.rotation.y = steer; }
    },
    dispose() { brakeDots?.dispose(); mat.dispose(); brakeMat.dispose(); brakeGeo.dispose(); shadowMat.map.dispose(); shadowMat.dispose(); shadowGeo.dispose(); },
  };
}
