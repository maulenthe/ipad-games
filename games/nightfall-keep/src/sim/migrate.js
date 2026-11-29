// Save migrations. When the state shape changes:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { SAVE_VERSION, createState } from './state.js';
import { buildMap, buildPaths } from './map.js';

import { newCouncil } from './council.js';

const STEPS = {
  4: (s) => {
    s.council = newCouncil(s.phase === 'won' ? s.night : s.night - 1);
    return s;
  },
  // v1 was the foundation build without gameplay (only tile markers):
  // start a fresh realm, keeping the seed.
  1: (s) => {
    const fresh = createState(s.seed ?? 1);
    fresh.saveVersion = 1; // migrate() increments
    return fresh;
  },
  // v2 -> v3 (NK-002): two rings of regions, road tree, troops. The heart keeps its slot ids 0..13,
  // its roads keep their ids 0..5 and geometry, so even a save in the middle of a night stays valid.
  2: (s) => {
    const map = buildMap();
    for (const old of s.slots) {
      const slot = map.slots[old.id];
      if (slot && old.building) slot.building = old.building;
    }
    s.regions = map.regions;
    s.slots = map.slots;
    s.paths = buildPaths(map.regions, map.slots);
    s.troops = [];
    s.stats.conquered = 0;
    s.stats.troopsLost = 0;
    for (const e of s.enemies) { e.ux = 0; e.uy = 0; }
    return s;
  },
  // v3 -> v4: existing buildings and ruins become unspecialized level-1 buildings.
  3: (s) => {
    for (const { building } of s.slots) {
      if (!building) continue;
      building.level = 1;
      building.path = null;
    }
    return s;
  },
};

export function migrate(data) {
  let s = data;
  if (s.saveVersion > SAVE_VERSION) {
    throw new Error('Spielstand stammt aus einer neueren Version');
  }
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`Keine Migration von Version ${s.saveVersion}`);
    s = stepFn(s);
    s.saveVersion += 1;
  }
  return s;
}
