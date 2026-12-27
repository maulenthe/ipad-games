// The keep in five stages (v0.154 "Vom Holzturm zur Festung"): what each opens, what the next one brings, and its settlers.
import { CONFIG } from '../config.js';
import { pointOnPath } from './map.js';
import { TEXT } from '../texts.js';

const K = CONFIG.castle;

/** True when (x, y) lies on the keep: its yard, or the picture of its stage standing up from it (a Festung is tall – a tap on its
 * towers means the keep). */
export function keepAt(state, x, y) {
  const { castle, keepTap, keepFoot } = CONFIG.map;
  if (Math.hypot(x, y + 30) <= castle.radius * 1.6) return true;
  const [half, height] = keepTap[state.castle.stage];
  return (x / half) ** 2 + ((y - (keepFoot - height / 2)) / (height / 2)) ** 2 <= 1;
}

/** Index of the keep's stage: 0 Holzturm … 4 Festung. */
export function keepStage(state) {
  return state.castle.stage;
}

export function stageDef(state) {
  return K.stages[state.castle.stage];
}

/** The stage index that opens `id` (see CONFIG.castle.unlocks); 0 when nothing opens it. */
export function unlockStage(id) {
  return Math.max(0, K.stages.findIndex(s => s.unlock === id));
}

export function hasUnlock(state, id) {
  return state.castle.stage >= unlockStage(id);
}

/** Why this building cannot be built yet, or null. A building without its own unlock is open from the start. */
export function closedReason(state, type) {
  const at = K.stages.findIndex(s => s.unlock === type);
  return state.castle.stage < at ? TEXT.no.closed(TEXT.buildings[type].name, TEXT.stages[at]) : null;
}

/** Why this upgrade is closed, or null: the master level waits for the keep. */
export function upgradeClosed(state, level) {
  return level < 3 || hasUnlock(state, 'master') ? null : TEXT.no.master(TEXT.stages[unlockStage('master')]);
}

/** The next stage, or null at the Festung: { stage, name, cost, unlock, income, hp } – income and hp are what it adds. */
export function nextStage(state) {
  const now = stageDef(state);
  const next = K.stages[state.castle.stage + 1];
  if (!next) return null;
  return { stage: state.castle.stage + 1, name: TEXT.stages[state.castle.stage + 1], cost: next.cost, unlock: { ...K.unlocks[next.unlock], ...TEXT.unlocks[next.unlock] },
    income: next.income - now.income, hp: Math.round(K.hp * next.hp) - Math.round(K.hp * now.hp) };
}

/** Distance from (x, y) to the nearest road (sampled). */
function roadDistance(state, x, y) {
  let best = Infinity;
  for (const path of state.paths) {
    for (let d = path.length; d > path.length - 520 && d > 0; d -= 20) {
      const p = pointOnPath(path, d);
      best = Math.min(best, Math.hypot(p.x - x, p.y - y));
    }
  }
  return best;
}

/** A quiet place for a settlers' building: off the roads, as near to the keep as its ground allows. `free(x, y)` = may it stand here?
 * Looks for a place with full distance to the roads first, then with less. Null when the village is full. */
export function settlerSite(state, free, reach) {
  const { roadGap, near, step } = CONFIG.settlers;
  for (const gap of [roadGap, roadGap * 0.6]) {
    for (let r = near; r <= reach; r += step) {
      for (let a = 0; a < 28; a++) {
        const x = Math.round(Math.cos(a / 28 * Math.PI * 2 + r) * r); const y = Math.round(Math.sin(a / 28 * Math.PI * 2 + r) * r);
        if (roadDistance(state, x, y) >= gap && free(x, y)) return { x, y };
      }
    }
  }
  return null;
}
