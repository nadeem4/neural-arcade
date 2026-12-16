// Loads the Kenney Car Kit models (CC0, licence in art/): the taxi and the four traffic cars, each a glTF scene with a `body` and four `wheel-*` nodes.
// Browser glue: it needs the page's import map for three. scene.js draws the cars; nothing here decides anything.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const CAR_FILES = ['taxi', 'sedan', 'suv', 'van', 'hatchback-sports']; // the taxi first, then the traffic types in the order traffic.js numbers them

// { taxi, cars }: the taxi's scene and the four traffic scenes. Fetches each file once; reject and the page falls back to its message.
export async function loadCarKit() {
  const loader = new GLTFLoader();
  const [taxi, ...cars] = await Promise.all(CAR_FILES.map((n) => loader.loadAsync(new URL(`./art/${n}.glb`, import.meta.url).href)));
  return { taxi: taxi.scene, cars: cars.map((g) => g.scene) };
}
