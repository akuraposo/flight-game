// Merpati Express — seeded randomness.
// One file, one job: a tiny deterministic generator so the same seed always builds
// the same islands, clouds and screenshot scenes.

/** Mulberry32: a small seeded generator with a long period. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from the given generator. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of `list` from the given generator. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}
