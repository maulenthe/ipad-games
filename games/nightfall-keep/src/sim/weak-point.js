// How strong tonight's attack is against the defence on its road: camp smoke, the morning's protection bar, the open-road warning.
import { CONFIG } from '../config.js';
import { buildingDef, isRoadBarrier, upgradeOptions } from './rules.js';
import { hasUnlock } from './keep.js';
import { distToSegment, goesAround } from './detour.js';
import { towerSites } from './placement.js';
import { castleArrowDamage, hasDecree } from './council.js';
import { behindWall, siteRange, towerRange } from './synergies.js';
import { exposedTo } from './exposure.js';
import { pointOnPath } from './map.js';
import { enemyHpFactor } from './waves.js';

const W = CONFIG.threat;
const T = CONFIG.troops;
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

/** Share of the road points within `range` of a place. */
const coverOf = (pts, at, range) => pts.filter(({ x, y }) => (x - at.x) ** 2 + (y - at.y) ** 2 <= range * range).length / pts.length;

const siteMemo = new WeakMap();
/**
 * Where „sichern“ puts the next archer tower for a road: of the places behind its wall (placement.js towerSites) the one that
 * reaches most of the road, never one where the enemies pass (exposure.js). { x, y, …, cover } or null when there is no such place.
 */
export function secureTowerSite(state, pathId) {
  let stamp = 0;
  for (const s of state.slots) if (s.building) stamp += s.building.ruined ? 1000 : 1;
  let memo = siteMemo.get(state);
  if (!memo || memo.stamp !== stamp) siteMemo.set(state, memo = { stamp, sites: new Map() });
  if (memo.sites.has(pathId)) return memo.sites.get(pathId);
  const pts = roadSamples(state.paths[pathId]);
  // Behind the wall means: on the keep's side of every wall across this road – or on the wall itself (its corner tower).
  const walls = state.paths[pathId].walls.map(w => state.slots[w.slot]).filter(slot => isRoadBarrier(slot.building));
  const onWall = (site, { wallLine: l }) => Boolean(l) && distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, site.x, site.y) <= CONFIG.placement.wallShape.toCorner;
  let best = null;
  for (const site of towerSites(state, pathId)) {
    if (!walls.every(wall => behindWall(site, wall) || onWall(site, wall))) continue;
    const cover = coverOf(pts, site, siteRange(state, 'archer', site));
    if (cover > (best?.cover ?? 0) && !exposedTo(state, site)) best = { ...site, cover };
  }
  memo.sites.set(pathId, best);
  return best;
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
    const cover = coverOf(pts, s, towerRange(state, s));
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

/** Damage per second of the soldiers on one enemy kind, as the fight counts it (troops.js): the level and path of their barracks
 * (spears hit riders and bosses harder), the drill decree; armour takes its part. `squads` = { share: how many of them meet this
 * attack, fresh: soldiers of barracks the plan adds }. */
function soldiersDps(state, type, { share, fresh }) {
  const e = CONFIG.enemies[type];
  const drill = hasDecree(state, 'drill') ? CONFIG.council.nodes.drill.factor : 1;
  const hit = (damage) => hitOn(type, damage * drill, false); // counted like an arrow, as the estimate always has (shields: measured that way)
  let sum = fresh * hit(T.damage);
  for (const t of state.troops) {
    const home = state.slots[t.home].building;
    const def = t.guard || !home ? null : buildingDef('barracks', home.level, home.path);
    sum += hit(t.guard ? CONFIG.council.nodes.guard.damage : (def?.troopDamage ?? T.damage) * (e.mounted || e.boss ? def?.antiHeavy ?? 1 : 1));
  }
  return sum * share / T.interval;
}

/** Seconds the given towers and the soldiers (`squads`, see soldiersDps) need to kill an attack. */
function killTime(state, counts, towers, squads) {
  let need = 0;
  for (const type in counts) {
    let dps = soldiersDps(state, type, squads) + hitOn(type, castleArrowDamage(state), false) / CONFIG.castle.interval * W.keepCover;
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
 * until it falls: the towers have that long (`bossStay`: measured against whole boss nights of the bots). */
function underFire(state, type, held, late) {
  const e = CONFIG.enemies[type];
  const road = (held ? W.wallSeconds : W.seconds) + late;
  if (!e.armor) return road;
  return (road * CONFIG.enemies.raider.speed / e.speed + state.castle.maxHp / (e.damage * CONFIG.nights.keepDamage / e.interval)) * W.bossStay;
}

/** What one building costs from its level to level `top` along `path` (today's prices). */
function costToTop(state, building, path, top = 3) {
  let cost = 0;
  const b = { ...building, path: building.path ?? path };
  while (b.level < top) { cost += upgradeOptions(state, b)[0].cost; b.level++; }
  return cost;
}

/** How well a side is protected tonight, 0..1: how long the enemy stays under fire, against the time towers and squads need to kill him.
 * Also what is missing: { protection, wall: the road has none, leak: kinds that walk around its wall, towers: how many more archer towers
 * it takes (at most `maxTowers`), upgrades: how many towers on this road it raises (`slot`: the first of them), barracks: new ones, first: 'upgrade', 'tower' or 'barracks',
 * whatever comes first (`next`: its gold, `after`: the protection it leads to), withWall: the protection once the wall stands
 * and is closed, cost: the gold of all of it }. Level 3 is only planned once the keep allows it.
 * `tight` = false: the wall's open end cannot be closed today, the towers have to make up for it. */
export function sideDefence(state, { pathId, counts }, tight = true, plan = true) {
  const path = state.paths[pathId];
  const towers = towersOn(state, path);
  const share = W.squads[state.wave.attacks.length > 1 ? 1 : 0]; // soldiers fall, and they cannot be everywhere
  const squads = { share, fresh: 0 };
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
  const need = { protection, wall: !walled, leak, towers: 0, upgrades: 0, barracks: 0, slot: null, path: null, site: null, first: null, next: 0, after: protection, withWall: protection, cost: 0 };
  if (protection >= W.safe || !plan) return need; // `plan` = false: only how well the side holds as it stands (the plan costs a search for tower places)
  // The plan counts on a wall across the road, closed where it can be. Step by step it takes what brings the most protection for its
  // gold: a tower on this road one level up, or a new archer tower.
  const rate = () => 1 / load(true, tight ? [] : leak);
  const armoured = Object.keys(counts).some(type => CONFIG.enemies[type].armor);
  const master = hasUnlock(state, 'master');
  // Against armour a new tower only counts at the highest level the keep allows today (level 1 hardly scratches it).
  const first = Object.keys(CONFIG.upgrades.archer)[0];
  const top = master ? 3 : 2;
  const fresh = armoured ? buildingDef('archer', top, first) : CONFIG.buildings.archer;
  const freshCost = CONFIG.buildings.archer.cost + (armoured ? costToTop(state, { type: 'archer', level: 1 }, first, top) : 0);
  const planned = new Map(); // slot id → the level the plan raises it to
  const site = secureTowerSite(state, pathId); // no new tower is planned where none can stand
  const barracks = state.slots.filter(s => s.building?.type === 'barracks').length;
  let now = rate();
  need.withWall = need.after = Math.min(1, now);
  for (let i = 0; i < W.maxSteps && now < W.safe; i++) {
    let best = null;
    if (need.towers < W.maxTowers && site) {
      towers.push({ def: fresh, cover: W.towerCover });
      best = { worth: (rate() - now) / freshCost, cost: freshCost };
      towers.pop();
    }
    for (const tower of towers) {
      if (!tower.slot) continue;
      const b = tower.slot.building;
      const { level, path } = planned.get(tower.slot.id) ?? b;
      if (level >= 3 || (level === 2 && !master)) continue;
      const def = tower.def;
      // Every way a tower can go counts (longbow or ballista): the one that brings the most for its gold.
      for (const option of upgradeOptions(state, { ...b, level, path })) {
        tower.def = option.def;
        const gain = rate() - now;
        if (!best || gain / option.cost > best.worth) best = { worth: gain / option.cost, cost: option.cost, tower, level: option.level, path: option.path };
      }
      tower.def = def;
    }
    // A barracks brings a squad (once the keep allows it, up to the most squads).
    const camp = CONFIG.buildings.barracks.cost;
    if (hasUnlock(state, 'barracks') && barracks + need.barracks < CONFIG.troops.maxSquads) {
      squads.fresh += T.onBuild;
      const worth = (rate() - now) / camp;
      squads.fresh -= T.onBuild;
      if (!best || worth > best.worth) best = { worth, cost: camp, barracks: true };
    }
    if (!best || best.worth <= 0) break;
    if (best.barracks) {
      squads.fresh += T.onBuild;
      need.barracks++;
    } else if (best.tower) {
      if (!planned.has(best.tower.slot.id)) need.upgrades++;
      planned.set(best.tower.slot.id, { level: best.level, path: best.path });
      best.tower.def = buildingDef(best.tower.slot.building.type, best.level, best.path);
      if (need.slot === null) { need.slot = best.tower.slot.id; need.path = best.path; }
    } else {
      towers.push({ def: fresh, cover: W.towerCover });
      need.site ??= site;
      need.towers++;
    }
    const opening = !need.first;
    if (opening) { need.first = best.barracks ? 'barracks' : best.tower ? 'upgrade' : 'tower'; need.next = best.cost; }
    need.cost += best.cost;
    now = rate();
    if (opening) need.after = Math.min(1, now);
  }
  return need;
}

/** Attacked roads that no tower reaches: [{ pathId, walled }]. */
export function unguardedRoads(state) {
  return state.wave.attacks.filter(({ pathId }) => !towersOn(state, state.paths[pathId]).length)
    .map(({ pathId }) => ({ pathId, walled: wallOn(state, state.paths[pathId]) }));
}
