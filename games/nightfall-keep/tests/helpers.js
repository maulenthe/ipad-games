// Test helpers: run nights headlessly and simple bot strategies for balancing tests.
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { applyAction, buildCost } from '../src/sim/actions.js';
import { pointOnPath } from '../src/sim/map.js';

export const DT = 1 / CONFIG.sim.tickRate;
const MAX_NIGHT_SECONDS = 600;

/** Runs the current night until morning, victory or defeat. onTick(state) may cast abilities. */
export function runNight(state, onTick) {
  const r = applyAction(state, { type: 'startNight' });
  if (!r.ok) throw new Error(r.reason);
  for (let i = 0; i < MAX_NIGHT_SECONDS / DT && state.phase === 'night'; i++) {
    onTick?.(state);
    step(state, DT);
  }
  if (state.phase === 'night') throw new Error('Nacht endet nicht');
}

/** Plays a full game with the given bot. Returns { phase, night }. */
export function playGame(state, bot, throughNight = CONFIG.nights.victoryNight) {
  while (state.phase === 'day' && state.night <= throughNight) {
    bot.day?.(state);
    runNight(state, bot.night);
  }
  return { phase: state.phase, night: state.night };
}

import { conquestInfo } from '../src/sim/actions.js';
import { buildCostOf, rebuildCostOf, isFrontier } from '../src/sim/rules.js';

const attackedRoads = (state) => state.wave.attacks.map((a) => state.paths[a.pathId]);
const owned = (state, s) => state.regions[s.regionId].owned;
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

function freeBuildSlots(state) {
  return state.slots.filter((s) => s.kind === 'build' && !s.building && owned(state, s));
}

function build(state, slot, building) {
  return applyAction(state, { type: 'build', slot: slot.id, building }).ok;
}

/** Point where a road meets the realm's outer defence (its outermost road slot). */
function frontOf(state, road) {
  return state.slots[road.walls[0].slot];
}

/** Never builds, never casts. */
export const passiveBot = {};

/** Only builds houses (greedy economy, no defence). */
export const greedyBot = {
  day(state) {
    for (const s of freeBuildSlots(state)) {
      if (state.gold < buildCost('house')) break;
      build(state, s, 'house');
    }
  },
};

const towersNear = (state, p, range) => state.slots.filter((s) => s.building?.type === 'archer'
  && !s.building.ruined && dist2(s, p) <= range * range).length;

function towerAt(state, p) {
  const range = CONFIG.buildings.archer.range * 0.85;
  const slot = freeBuildSlots(state).filter((s) => dist2(s, p) <= range * range)
    .sort((a, b) => dist2(a, p) - dist2(b, p))[0];
  if (slot && state.gold >= buildCostOf(state, 'archer')) return build(state, slot, 'archer');
  return false;
}

function defend(state, perRoad) {
  const range = CONFIG.buildings.archer.range * 0.85;
  for (const road of attackedRoads(state)) {
    const front = frontOf(state, road);
    while (towersNear(state, front, range) < perRoad && towerAt(state, front));
  }
}

function defendAgainstShields(state) {
  const { range } = CONFIG.buildings.mage;
  for (const { pathId, counts } of state.wave.attacks) {
    if (!counts.shieldbearer) continue;
    const front = frontOf(state, state.paths[pathId]);
    const withinRange = (slot) => dist2(slot, front) <= range * range;
    if (state.slots.some((slot) => slot.building?.type === 'mage' && !slot.building.ruined && withinRange(slot))) continue;
    const slot = freeBuildSlots(state).filter(withinRange).sort((a, b) => dist2(a, front) - dist2(b, front))[0];
    if (slot && state.gold >= buildCostOf(state, 'mage')) build(state, slot, 'mage');
  }
}

function economy(state, maxHouses) {
  for (const s of state.slots) {
    if (s.kind === 'feature' && !s.building && owned(state, s)) {
      const type = { goldmine: 'mine', forest: 'lumber', quarry: 'mason' }[s.feature];
      if (type && state.gold >= buildCostOf(state, type)) build(state, s, type);
    }
  }
  const houses = state.slots.filter((s) => s.building?.type === 'house').length;
  if (houses < maxHouses) {
    // Houses away from the front: the slot farthest from every attacked road.
    const fronts = attackedRoads(state).map((r) => frontOf(state, r));
    const slot = freeBuildSlots(state).sort((a, b) => Math.min(...fronts.map((f) => dist2(b, f))) - Math.min(...fronts.map((f) => dist2(a, f))))[0];
    if (slot && state.gold >= buildCost('house')) build(state, slot, 'house');
  }
}

function walls(state) {
  for (const road of attackedRoads(state)) {
    const wall = frontOf(state, road);
    if (!wall.building && state.gold >= buildCostOf(state, 'palisade')) build(state, wall, 'palisade');
  }
}

function traps(state) {
  if (state.night < 5) return;
  const reserve = buildCostOf(state, 'fireTrap') + CONFIG.buildings.archer.cost;
  for (const road of attackedRoads(state)) {
    if (state.gold < reserve) return;
    if (road.walls.some(({ slot }) => state.slots[slot].building?.type === 'fireTrap')) continue;
    const target = pointOnPath(road, road.walls[0].d + 65);
    applyAction(state, { type: 'place', building: 'fireTrap', x: target.x, y: target.y });
  }
}

function rebuild(state) {
  for (const s of state.slots) {
    const b = s.building;
    if (b?.ruined && state.gold >= rebuildCostOf(state, b.type, b.level, b.path)) applyAction(state, { type: 'rebuild', slot: s.id });
  }
}

/** A sensible player without expansion: towers at attacked fronts, a few houses, palisades. */
export const turtleBot = {
  day(state, allowTraps = true) {
    rebuild(state);
    defendAgainstShields(state);
    defend(state, 1);
    economy(state, state.night <= 3 ? 2 : 0);
    defend(state, 2);
    if (state.night >= 2) walls(state);
    defend(state, 3);
    if (allowTraps) traps(state);
  },
};

const FEATURE_PRIO = { goldmine: 3, quarry: 2, forest: 1, grove: 0 };

function developRealm(state) {
  for (const id of ['armory', 'guard', 'volleys', 'tax', 'trade', 'blessing', 'spring', 'embers']) {
    applyAction(state, { type: 'buyDecree', id });
  }
  const slots = freeBuildSlots(state).sort((a, b) => dist2(a, { x: 0, y: 0 }) - dist2(b, { x: 0, y: 0 }));
  for (const slot of slots) {
    const type = slot.regionId === 0 || slot.id % 2 === 0 ? 'mage' : 'archer';
    if (state.gold >= buildCostOf(state, type)) build(state, slot, type);
  }
  const paths = { archer: 'longbow', mage: 'fire', palisade: 'stone', mine: 'deep', house: 'market', mason: 'keep' };
  for (const slot of state.slots) {
    const b = slot.building;
    const path = paths[b?.type];
    if (!b || b.ruined || !path) continue;
    while (b.level < 3 && applyAction(state, { type: 'upgrade', slot: slot.id, path: b.path ?? path }).ok) {
      // Keep upgrading while the budget permits.
    }
  }
}

/** A sensible player who also expands: barracks, conquers resource regions, then defends the longer front. */
export const solidBot = {
  day(state) {
    const classic = state.campaign !== 'short';
    rebuild(state);
    defendAgainstShields(state);
    if (classic) for (const id of ['armory', 'guard', 'volleys']) applyAction(state, { type: 'buyDecree', id });
    defend(state, 1);
    const hasBarracks = state.slots.some((s) => s.building?.type === 'barracks');
    if (!hasBarracks && state.night >= (classic ? 3 : 2)) {
      const slot = freeBuildSlots(state).sort((a, b) => dist2(a, { x: 0, y: 0 }) - dist2(b, { x: 0, y: 0 }))[0];
      if (slot && state.gold >= buildCostOf(state, 'barracks')) build(state, slot, 'barracks');
    }
    // Expansion first when troops are ready: it pays for itself through resource fields.
    const earlyConquest = classic ? state.night >= 5 && state.night <= 8 : state.night >= 3 && state.night <= 7;
    if (earlyConquest || (state.night > 8 && state.night % 3 === 0 && state.stats.conquered < 8)) {
      const g = state.regions.filter((r) => isFrontier(state, r))
        .sort((a, b) => (FEATURE_PRIO[b.feature] ?? -1) - (FEATURE_PRIO[a.feature] ?? -1) || a.id - b.id)[0];
      if (g) {
        const { cost, reason } = conquestInfo(state, g);
        const reserve = classic ? CONFIG.buildings.archer.cost : 0;
        if (!reason && state.gold >= cost.gold + reserve) applyAction(state, { type: 'conquer', region: g.id });
      }
    }
    economy(state, state.night <= 3 ? 2 : 0);
    defend(state, 1);
    defend(state, 2);
    if (state.night >= 2) walls(state);
    defend(state, 3);
    if (state.night > 8) developRealm(state);
    if (classic) traps(state);
  },
};

// The short campaign can be won by daytime construction alone.
export const wallCampaignBot = {
  day(state) {
    turtleBot.day(state);
    for (const { id, building } of state.slots) {
      if (building?.type === 'palisade' && !building.ruined && building.level < 3) {
        applyAction(state, { type: 'upgrade', slot: id, path: 'stone' });
      }
    }
  },
};

export const archerCampaignBot = {
  day(state) {
    rebuild(state);
    defend(state, 1);
    economy(state, 2);
    defend(state, 2);
    applyAction(state, { type: 'buyDecree', id: 'armory' });
    for (const { id, building } of state.slots) {
      if (building?.type === 'archer' && !building.ruined && building.level < 3) {
        applyAction(state, { type: 'upgrade', slot: id, path: 'longbow' });
      }
    }
    defend(state, 3);
  },
};
