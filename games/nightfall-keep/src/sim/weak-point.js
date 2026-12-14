// The mage tower's sight: before the night it names the attacked road with the thinnest defence.
import { CONFIG } from '../config.js';
import { buildingDef } from './rules.js';
import { synergyBonus } from './synergies.js';
import { pointOnPath } from './map.js';
import { isVanguard } from './waves.js';

const W = CONFIG.weakPoint;
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

/** Points along the village end of a road, where towers and troops meet the enemies. */
function roadSamples(path) {
  const pts = [];
  const from = Math.max(0, path.length - W.roadReach);
  for (let k = 0; k < W.samples; k++) {
    const { x, y } = pointOnPath(path, from + (path.length - W.keepGap - from) * k / (W.samples - 1), tmp);
    pts.push({ x, y });
  }
  return pts;
}

/** Damage per second on each attacked road: towers weighted by how much of the road they reach, troops at their post. */
function roadDefence(state, roads) {
  const dps = roads.map(() => 0);
  for (const s of state.slots) {
    const b = s.building;
    if (!b || b.ruined) continue;
    const def = buildingDef(b.type, b.level, b.path);
    if (!def.range) continue;
    const r2 = (def.range + synergyBonus(state, s, 'range')) ** 2;
    roads.forEach((pts, i) => {
      const covered = pts.filter(({ x, y }) => (x - s.x) ** 2 + (y - s.y) ** 2 <= r2).length;
      dps[i] += def.damage / def.interval * covered / pts.length;
    });
  }
  // Each troop stands at its rally point or the nearest attacked road (as the night posts them).
  const troop = CONFIG.troops.damage / CONFIG.troops.interval;
  for (const t of state.troops) {
    const home = state.slots[t.home];
    const at = home.rally ?? home;
    let best = 0; let bestD = Infinity;
    roads.forEach((pts, i) => {
      for (const { x, y } of pts) {
        const d = (x - at.x) ** 2 + (y - at.y) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
    });
    if (!home.rally || bestD <= CONFIG.troops.engageRadius ** 2) dps[best] += troop;
  }
  return dps;
}

/** Enemy LP of one attack (`counts` = { type: n }). */
function enemyLp(counts) {
  let lp = 0;
  for (const type in counts) lp += counts[type] * CONFIG.enemies[type].hp;
  return lp;
}

/**
 * QA 13.12.: the smoke over each camp by day. Each attack of the coming night with `share` = its enemy LP against the
 * heaviest attack (0..1; a vanguard counts `W.vanguardThreat`, it only plunders and flees). `main` marks the main force:
 * the heaviest of two or more attacks, when the next one is at most `W.mainShare` of it.
 * The main force also carries `ratio` (its LP / the next camp's, one decimal) and `than` (that camp's pathId).
 * Returns [{ pathId, share, main, ratio?, than? }] in the order of `state.wave.attacks`.
 */
export function campThreat(state) {
  const lp = state.wave.attacks.map(({ pathId, counts }) => enemyLp(counts) * (isVanguard(state, pathId) ? W.vanguardThreat : 1));
  const top = Math.max(1, ...lp);
  const second = lp.length > 1 ? [...lp].sort((a, b) => b - a)[1] : top;
  let next = -1;
  lp.forEach((v, i) => { if (v !== top && (next < 0 || v > lp[next])) next = i; });
  return state.wave.attacks.map(({ pathId }, i) => {
    const main = lp[i] === top && second <= top * W.mainShare;
    const t = { pathId, share: lp[i] / top, main };
    // QA 14.12.: the main force names how much heavier it is than the next camp ("3× stärker als Westweg").
    if (main) { t.ratio = Math.round(top / Math.max(1, lp[next]) * 10) / 10; t.than = state.wave.attacks[next].pathId; }
    return t;
  });
}

/**
 * The weakest attacked road for the coming night, or null without a standing mage tower.
 * Returns { pathId, x, y, threat (enemy LP), dps (damage per second), seconds (threat / dps) }.
 */
export function weakPoint(state) {
  if (!state.slots.some(({ building }) => building?.type === W.seer && !building.ruined)) return null;
  const attacks = state.wave.attacks;
  if (!attacks.length) return null;
  const roads = attacks.map(({ pathId }) => roadSamples(state.paths[pathId]));
  const dps = roadDefence(state, roads);
  let worst = null;
  attacks.forEach(({ pathId, counts }, i) => {
    const threat = enemyLp(counts);
    const seconds = threat / Math.max(1, dps[i]);
    if (!worst || seconds > worst.seconds) {
      const { x, y } = pointOnPath(state.paths[pathId], state.paths[pathId].length - CONFIG.placement.frontDistance, tmp);
      worst = { pathId, x, y, threat, dps: Math.round(dps[i]), seconds: Math.round(seconds) };
    }
  });
  return worst;
}

/**
 * Attacked roads that nothing damages in the coming night: no tower or troop reaches them and no fire trap
 * stands on them. A wall alone only holds the enemies up, so a road behind a bare wall counts too.
 * Returns [{ pathId, name, x, y, walled, enemies }] (x, y = the road in front of the village).
 */
export function unguardedRoads(state) {
  const attacks = state.wave?.attacks ?? [];
  if (!attacks.length) return [];
  const dps = roadDefence(state, attacks.map(({ pathId }) => roadSamples(state.paths[pathId])));
  const out = [];
  attacks.forEach(({ pathId, counts }, i) => {
    if (dps[i] > 0) return;
    const onRoad = state.slots.filter((s) => s.kind === 'wall' && s.pathId === pathId && s.building && !s.building.ruined);
    if (onRoad.some((s) => s.building.type === 'fireTrap')) return;
    const path = state.paths[pathId];
    const { x, y } = pointOnPath(path, path.length - CONFIG.placement.frontDistance, tmp);
    let enemies = 0;
    for (const type in counts) enemies += counts[type];
    out.push({ pathId, name: path.name, x, y, walled: onRoad.length > 0, enemies });
  });
  return out;
}

/** QA 13.12.: at night, every hurt road barrier (palisade, gate) that enemies are hitting right now, with its LP –
 * the HUD shows the number before the wall falls. */
export function gatesUnderAttack(state) {
  const out = [];
  for (const s of state.slots) {
    const b = s.building;
    if (s.kind !== 'wall' || !b || b.ruined || b.hp <= 0 || b.hp >= b.maxHp || CONFIG.buildings[b.type].blocksRoad === false) continue;
    const attackers = state.enemies.filter(e => e.target?.kind === 'slot' && e.target.id === s.id).length;
    if (attackers) out.push({ id: s.id, x: s.x, y: s.y, hp: Math.ceil(b.hp), attackers });
  }
  return out;
}
