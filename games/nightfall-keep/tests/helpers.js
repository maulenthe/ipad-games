// Test helpers: run nights headlessly and simple bot strategies for balancing tests.
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { applyAction, buildCost, rebuildCost } from '../src/sim/actions.js';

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
export function playGame(state, bot) {
  for (let guard = 0; guard < 100 && (state.phase === 'day'); guard++) {
    bot.day?.(state);
    runNight(state, bot.night);
  }
  return { phase: state.phase, night: state.night };
}

const angleOf = (x, y) => Math.atan2(y, x);
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const attackedRoads = (state) => state.wave.attacks.map((a) => state.paths[a.pathId]);
const roadAngle = (p) => angleOf(p.sx, p.sy);

function freeBuildSlots(state) {
  return state.slots.filter((s) => s.kind === 'build' && !s.building);
}

function build(state, slot, building) {
  return applyAction(state, { type: 'build', slot: slot.id, building }).ok;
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

/** Casts fire rain on the densest enemy cluster when ready. */
function castFireRain(state) {
  if (state.abilities.fireRain.cd > 0 || state.enemies.length === 0) return;
  const r = CONFIG.abilities.fireRain.radius;
  let best = null; let bestN = 0;
  for (const e of state.enemies) {
    let n = 0;
    for (const o of state.enemies) if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= r * r * 0.5) n++;
    if (n > bestN) { bestN = n; best = e; }
  }
  if (best && bestN >= 3) applyAction(state, { type: 'fireRain', x: best.x, y: best.y });
}

/** Free outer slot closest (by angle) to angle a. */
function outerSlotNear(state, a) {
  return freeBuildSlots(state)
    .filter((s) => Math.hypot(s.x, s.y) > 100)
    .sort((p, q) => angDiff(angleOf(p.x, p.y), a) - angDiff(angleOf(q.x, q.y), a))[0];
}

const towerCovers = (slot, road) => angDiff(angleOf(slot.x, slot.y), roadAngle(road)) < Math.PI / 4;

/**
 * A sensible player: reads the wave preview, puts towers next to attacked roads,
 * invests in a few houses early, blocks attacked roads with palisades, rebuilds ruins.
 */
export const solidBot = {
  day(state) {
    const towers = () => state.slots.filter((s) => s.building?.type === 'archer' && !s.building.ruined);
    for (const s of state.slots) {
      const b = s.building;
      if (b?.ruined && state.gold >= rebuildCost(b.type)) applyAction(state, { type: 'rebuild', slot: s.id });
    }
    const roads = attackedRoads(state);
    for (const road of roads) {
      if (towers().some((t) => towerCovers(t, road))) continue;
      const slot = outerSlotNear(state, roadAngle(road));
      if (slot && state.gold >= buildCost('archer')) build(state, slot, 'archer');
    }
    const houses = state.slots.filter((s) => s.building?.type === 'house').length;
    if (state.night <= 3 && houses < 2) {
      const inner = freeBuildSlots(state).sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y))[0];
      if (inner && state.gold >= buildCost('house')) build(state, inner, 'house');
    }
    // A second tower on each attacked road before walls.
    for (const road of roads) {
      if (towers().filter((t) => towerCovers(t, road)).length >= 2) continue;
      const slot = outerSlotNear(state, roadAngle(road));
      if (slot && towerCovers(slot, road) && state.gold >= buildCost('archer')) build(state, slot, 'archer');
    }
    if (state.night >= 2) {
      for (const road of roads) {
        const wall = state.slots.find((s) => s.kind === 'wall' && s.pathId === road.id);
        if (!wall.building && state.gold >= buildCost('palisade')) build(state, wall, 'palisade');
      }
    }
  },
  night: castFireRain,
};
