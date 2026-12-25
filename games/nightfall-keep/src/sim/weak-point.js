// How strong tonight's attack is against the defence on its road: camp smoke, the morning's protection bar, the open-road warning.
import { CONFIG } from '../config.js';
import { buildingDef, isRoadBarrier } from './rules.js';
import { castleArrowDamage } from './council.js';
import { synergyBonus } from './synergies.js';
import { pointOnPath } from './map.js';
import { enemyHpFactor } from './waves.js';

const W = CONFIG.threat;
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

/** The towers that reach a road: [{ def, cover }] with `cover` = share of the road inside their range. */
function towersOn(state, path) {
  const pts = roadSamples(path);
  const out = [];
  for (const s of state.slots) {
    const b = s.building;
    if (!b || b.ruined) continue;
    const def = buildingDef(b.type, b.level, b.path);
    if (!def.range) continue;
    const r2 = (def.range + synergyBonus(state, s, 'range')) ** 2;
    const cover = pts.filter(({ x, y }) => (x - s.x) ** 2 + (y - s.y) ** 2 <= r2).length / pts.length;
    if (cover) out.push({ def, cover });
  }
  return out;
}

/** Damage one hit does to this enemy type: shields stop arrows, magic breaks them, armour takes a fixed part. */
function hitOn(type, damage, magic) {
  const e = CONFIG.enemies[type];
  const hit = damage * ((magic ? e.magicDamageFactor : e.arrowDamageFactor) ?? 1);
  return e.armor ? Math.max(1, hit - e.armor) : hit;
}

const wallOn = (state, path) => path.walls.some(({ slot }) => isRoadBarrier(state.slots[slot].building));

/** Enemy LP of one attack (`counts` = { type: n }). */
function enemyLp(state, counts) {
  let lp = 0;
  for (const type in counts) lp += counts[type] * CONFIG.enemies[type].hp;
  return lp * enemyHpFactor(state.night);
}

/** Enemy LP of each attack against the heaviest one (0..1), in the order of `state.wave.attacks` – the camp smoke by day. */
export function campShares(state) {
  const lp = state.wave.attacks.map(({ counts }) => enemyLp(state, counts));
  const top = Math.max(1, ...lp);
  return lp.map(v => v / top);
}

/** Seconds the given towers and `squads` soldiers need to kill an attack. */
function killTime(state, counts, towers, squads) {
  let need = 0;
  for (const type in counts) {
    let dps = squads * hitOn(type, CONFIG.troops.damage, false) / CONFIG.troops.interval
      + hitOn(type, castleArrowDamage(state), false) / CONFIG.castle.interval * W.keepCover;
    for (const { def, cover } of towers) dps += hitOn(type, def.damage, def.splash) * (def.splash ? W.splash : 1) / def.interval * cover;
    const { hp, boss } = CONFIG.enemies[type];
    need += counts[type] * hp * enemyHpFactor(state.night, boss) / Math.max(0.01, dps);
  }
  return need;
}

/** How well a side is protected tonight, 0..1: how long the enemy stays in reach, against the time towers and squads need to kill him.
 * Also what is missing: { protection, wall: true when the road has none, towers: how many more archer towers it takes (at most `maxTowers`) }. */
export function sideDefence(state, { pathId, counts }) {
  const path = state.paths[pathId];
  const towers = towersOn(state, path);
  const squads = state.troops.length * W.squads[state.wave.attacks.length > 1 ? 1 : 0]; // soldiers fall, and they cannot be everywhere
  const walled = wallOn(state, path);
  const last = state.wave.queue.findLast(q => q.pathId === pathId)?.t ?? 0;
  const hold = W.wallSeconds + last * W.spawnShare;
  const protection = Math.min(1, (walled ? hold : W.seconds + last * W.spawnShare) / killTime(state, counts, towers, squads));
  let more = 0;
  if (protection < W.safe) {
    while (more < W.maxTowers && hold / killTime(state, counts, towers, squads) < W.safe) {
      towers.push({ def: CONFIG.buildings.archer, cover: W.towerCover });
      more++;
    }
  }
  return { protection, wall: !walled, towers: more };
}

/** Attacked roads that no tower reaches: [{ pathId, walled }]. */
export function unguardedRoads(state) {
  return state.wave.attacks.filter(({ pathId }) => !towersOn(state, state.paths[pathId]).length)
    .map(({ pathId }) => ({ pathId, walled: wallOn(state, state.paths[pathId]) }));
}
