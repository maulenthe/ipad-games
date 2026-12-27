// How strong tonight's attack is against the defence on its road: camp smoke, the morning's protection bar, the open-road warning.
import { CONFIG } from '../config.js';
import { buildingDef, isRoadBarrier, upgradeOptions } from './rules.js';
import { hasUnlock } from './keep.js';
import { goesAround } from './detour.js';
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
    if (cover) out.push({ def, cover, slot: s });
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

/** Kinds of this attack that walk around every wall on their road tonight: the wall does not hold them. */
function walkers(state, path, counts) {
  const walls = path.walls.filter(({ slot }) => isRoadBarrier(state.slots[slot].building));
  return Object.keys(counts).filter(type => walls.length && walls.every(wall => goesAround(wall, CONFIG.enemies[type])));
}

/** Seconds a kind stays under fire: at a wall longer than on an open road. An armoured boss walks slowly and then stands at the keep
 * until it falls: the towers have that long. */
function underFire(state, type, held, late) {
  const e = CONFIG.enemies[type];
  const road = (held ? W.wallSeconds : W.seconds) + late;
  if (!e.armor) return road;
  return road * CONFIG.enemies.raider.speed / e.speed + state.castle.maxHp / (e.damage * CONFIG.nights.keepDamage / e.interval);
}

/** What one building costs from its level to level 3 along `path` (today's prices). */
function costToTop(state, building, path) {
  let cost = 0;
  const b = { ...building, path: building.path ?? path };
  while (b.level < 3) { cost += upgradeOptions(state, b)[0].cost; b.level++; }
  return cost;
}

/** How well a side is protected tonight, 0..1: how long the enemy stays under fire, against the time towers and squads need to kill him.
 * Also what is missing: { protection, wall: the road has none, leak: kinds that walk around its wall, towers: how many more archer towers
 * it takes (at most `maxTowers`), cost: their gold }. Against armour only strong hits count: then `upgrades` towers on this road go to
 * level 3 first (`slot`: the first of them, `stage`: the keep stage that has to stand before), and new towers are counted at level 3.
 * `tight` = false: the wall's open end cannot be closed today, the towers have to make up for it. */
export function sideDefence(state, { pathId, counts }, tight = true) {
  const path = state.paths[pathId];
  const towers = towersOn(state, path);
  const squads = state.troops.length * W.squads[state.wave.attacks.length > 1 ? 1 : 0]; // soldiers fall, and they cannot be everywhere
  const walled = wallOn(state, path);
  const leak = walled ? walkers(state, path, counts) : [];
  const late = (state.wave.queue.findLast(q => q.pathId === pathId)?.t ?? 0) * W.spawnShare;
  // Share of the time under fire that the defence needs, summed over the kinds (1 = just enough).
  const load = (wall, around) => {
    let sum = 0;
    for (const type in counts) sum += killTime(state, { [type]: counts[type] }, towers, squads) / underFire(state, type, wall && !around.includes(type), late);
    return sum;
  };
  const protection = Math.min(1, 1 / load(walled, leak));
  const need = { protection, wall: !walled, leak, towers: 0, upgrades: 0, slot: null, cost: 0, stage: null };
  if (protection >= W.safe) return need;
  const open = () => 1 / load(true, tight ? [] : leak) < W.safe; // the plan counts on a wall across the road, closed where it can be
  const armoured = Object.keys(counts).some(type => CONFIG.enemies[type].armor);
  let fresh = CONFIG.buildings.archer; let price = CONFIG.buildings.archer.cost;
  if (armoured) {
    if (!hasUnlock(state, 'master')) need.stage = CONFIG.castle.stages.findIndex(s => s.unlock === 'master');
    const master = { ...state, castle: { ...state.castle, stage: CONFIG.castle.stages.length - 1 } };
    for (const tower of towers.filter(t => t.slot.building.level < 3).sort((a, b) => b.cover - a.cover)) {
      if (!open()) break;
      const b = tower.slot.building;
      const top = b.path ?? Object.keys(CONFIG.upgrades[b.type])[0];
      tower.def = buildingDef(b.type, 3, top);
      need.upgrades++; need.cost += costToTop(master, b, top);
      need.slot ??= tower.slot.id;
    }
    const top = Object.keys(CONFIG.upgrades.archer)[0];
    fresh = buildingDef('archer', 3, top);
    price += costToTop(master, { type: 'archer', level: 1 }, top);
  }
  while (need.towers < W.maxTowers && open()) {
    towers.push({ def: fresh, cover: W.towerCover });
    need.towers++; need.cost += price;
  }
  return need;
}

/** Attacked roads that no tower reaches: [{ pathId, walled }]. */
export function unguardedRoads(state) {
  return state.wave.attacks.filter(({ pathId }) => !towersOn(state, state.paths[pathId]).length)
    .map(({ pathId }) => ({ pathId, walled: wallOn(state, state.paths[pathId]) }));
}
