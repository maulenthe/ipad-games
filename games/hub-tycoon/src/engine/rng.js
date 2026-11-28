// Seeded, serialisable RNG (mulberry32). The RNG state lives inside the game
// state (state.rng) so saves and tests are fully deterministic.

export function seedRng(seed) {
  return (seed >>> 0) || 1;
}

/** Returns a float in [0, 1) and advances state.rng. */
export function random(state) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Integer in [min, max] inclusive. */
export function randInt(state, min, max) {
  return min + Math.floor(random(state) * (max - min + 1));
}

/** Random element of a non-empty array. */
export function pick(state, list) {
  return list[Math.floor(random(state) * list.length)];
}
