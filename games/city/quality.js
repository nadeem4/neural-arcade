// Every quality number for the 3D stage, in one pure place. Phones get a lighter tier; scene.js and scene-look.js only read it.
// reducedMotion is accepted so later slices (bloom, traffic counts) can key off it; nothing here animates, so today it changes no number.
// peopleDrawn is how many of the baked people (people.js POPULATION, the same on every device) are drawn; the city score never depends on it. peopleTypes is how many of the four kit characters are used: each type and pose is one draw call.
// bloom adds a soft additive glow over lit lamps (glow.js) and the post pass of bloom, grade and vignette (scene.js); high tier only, the same in record mode. laneDashes and arrows (dashed lane lines, one-way arrows on the street) are left out on phones. roofBoxes (rooftop boxes on big flat roofs) is building detail. anisotropy is the most the ground textures are sharpened at a slant (the GPU may allow less).
const DESKTOP = { shadowSize: 2048, pixelRatio: 2, anisotropy: 8, roofBoxes: true, softShadows: true, laneDashes: true, arrows: true, peopleDrawn: 60, peopleTypes: 4, bloom: true };
const PHONE = { shadowSize: 1024, pixelRatio: 1.5, anisotropy: 2, roofBoxes: false, softShadows: false, laneDashes: false, arrows: false, peopleDrawn: 24, peopleTypes: 3, bloom: false };

// The one phone width: the same 720 px the CSS phone block uses. main.js (labels, sheets) and scene.js (the taxi box) both ask it.
export const PHONE_WIDTH = '(max-width: 720px)';
let narrow; // the query is made once (its `matches` stays live): matchMedia is slow and the scene asks every frame
export const narrowScreen = () => !!(narrow ??= globalThis.matchMedia?.(PHONE_WIDTH))?.matches;

export function tierFor({ phone = false } = {}) {
  return { ...(phone ? PHONE : DESKTOP) };
}

// Street furniture (scene-furniture.js): treeStep keeps every nth OSM tree, crownBlobs is blobs per crown, lampGlow lights the lamp heads, shadows lets trees and the L cast.
export function furnitureTier({ phone = false } = {}) {
  return phone ? { treeStep: 2, crownBlobs: 1, lampGlow: false, shadows: false } : { treeStep: 1, crownBlobs: 3, lampGlow: true, shadows: true };
}
