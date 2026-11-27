// Merpati Express — terrain: the island chain the game flies over.
// One file, one job: it builds the islands, the sea, the clouds and the runway,
// answers how high the ground is anywhere, and draws the world the pilot sees.

import { mulberry32, randomRange } from './random.js';
import { RUNWAY, START_STRIP } from './config.js';

const WORLD_SEED = 20261127;

/** Islands as soft hills: centre, radius and peak height in metres. */
export const ISLANDS = buildIslands();

/** Clouds as soft billboards: world position, size and drift. */
export const CLOUDS = buildClouds();

/** Buoys that mark the harbour approach, drawn as tiny orange dots. */
export const BUOYS = buildBuoys();

function buildIslands() {
  const random = mulberry32(WORLD_SEED);
  const islands = [
    // The home island, big and flat where the runway sits — kept clear of the
    // runway corridor so the tarmac, not grass, fills the landing view.
    { x: -720, z: 8600, radius: 480, height: 26, town: true },
    { x: 820, z: 8800, radius: 380, height: 60, town: false },
    // Harbour islands the first sortie threads between.
    { x: -520, z: 1400, radius: 380, height: 48, town: true },
    { x: 480, z: 2600, radius: 330, height: 70, town: false },
    { x: -460, z: 4200, radius: 300, height: 55, town: false },
    { x: 540, z: 5600, radius: 360, height: 80, town: true },
    // The mountain pass: taller ridges the second sortie climbs through.
    { x: -420, z: 2400, radius: 260, height: 210, town: false },
    { x: 380, z: 3800, radius: 280, height: 260, town: false },
    { x: -360, z: 5400, radius: 300, height: 235, town: false },
    { x: 420, z: 6600, radius: 240, height: 190, town: false },
    // Far islets for the horizon.
    { x: -900, z: 7200, radius: 300, height: 90, town: false },
    { x: 950, z: 7800, radius: 340, height: 120, town: false },
  ];
  for (let index = 0; index < 14; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    islands.push({
      x: side * randomRange(random, 650, 1100),
      z: randomRange(random, 800, 8200),
      radius: randomRange(random, 120, 260),
      height: randomRange(random, 25, 110),
      town: random() < 0.3,
    });
  }
  return islands;
}

function buildClouds() {
  const random = mulberry32(WORLD_SEED + 7);
  const clouds = [];
  for (let index = 0; index < 26; index += 1) {
    clouds.push({
      x: randomRange(random, -1400, 1400),
      z: randomRange(random, 400, 9500),
      y: randomRange(random, 260, 520),
      size: randomRange(random, 90, 260),
      puff: random(),
    });
  }
  return clouds;
}

function buildBuoys() {
  const buoys = [];
  for (let z = 900; z <= 8100; z += 900) buoys.push({ x: -70, z });
  return buoys;
}

/** Height of the ground in metres at world (x, z); the sea is 0. */
export function terrainHeightAt(x, z) {
  if (x > RUNWAY.x - RUNWAY.halfWidth && x < RUNWAY.x + RUNWAY.halfWidth && z > RUNWAY.zStart && z < RUNWAY.zEnd) return 0;
  if (x > START_STRIP.x - START_STRIP.halfWidth && x < START_STRIP.x + START_STRIP.halfWidth && z > START_STRIP.zStart && z < START_STRIP.zEnd) return 0;
  let height = 0;
  for (let index = 0; index < ISLANDS.length; index += 1) {
    const island = ISLANDS[index];
    const dx = x - island.x;
    const dz = z - island.z;
    const distanceSq = dx * dx + dz * dz;
    const radiusSq = island.radius * island.radius;
    if (distanceSq < radiusSq * 2.25) {
      const falloff = Math.exp(-distanceSq / radiusSq);
      height = Math.max(height, island.height * falloff);
    }
  }
  return height;
}

/** True when the point sits over the runway strip. */
export function overRunway(x, z) {
  return (
    x > RUNWAY.x - RUNWAY.halfWidth &&
    x < RUNWAY.x + RUNWAY.halfWidth &&
    z > RUNWAY.zStart &&
    z < RUNWAY.zEnd
  );
}
