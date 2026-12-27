// Test helpers: run nights headlessly and simple bot strategies for balancing tests.
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { applyAction, newBuilding } from '../src/sim/actions.js';
import { pointOnPath } from '../src/sim/map.js';
import { inspectSite, secureTowerSite } from '../src/sim/placement.js';
import { siteBonus, terrainOf } from '../src/sim/terrain.js';
import { buildCostOf } from '../src/sim/rules.js';
import { closedReason, hasUnlock, nextStage } from '../src/sim/keep.js';
import { closeLeak, secureWallLine, suggestWallLine } from '../src/sim/wall-line.js';
import { advise, growStep, morningChoice } from '../src/sim/morning-choice.js';
import { fortress } from '../src/sim/fortress.js';
import { planRing } from '../src/sim/ring-plan.js';
import { wallNodes } from '../src/sim/wall-shape.js';
import { sideDefence } from '../src/sim/weak-point.js';

export const DT = 1 / CONFIG.sim.tickRate;
const MAX_NIGHT_SECONDS = 600;
const TAU = Math.PI * 2;

/** Runs the current night until morning, victory or defeat. */
export function runNight(state, onTick) {
  const r = applyAction(state, { type: 'startNight' });
  if (!r.ok) throw new Error(r.reason);
  for (let i = 0; i < MAX_NIGHT_SECONDS / DT && state.phase === 'night'; i++) {
    onTick?.(state);
    step(state, DT);
  }
  if (state.phase === 'night') throw new Error('The night does not end');
}

/** Plays with the given bot until the game ends or `throughNight` is survived. Returns { phase, night }. */
export function playGame(state, bot, throughNight = Infinity) {
  while (state.phase === 'day' && state.night <= throughNight) {
    bot.day?.(state);
    runNight(state);
  }
  return { phase: state.phase, night: state.night };
}

/** Nearest valid site for a building around a point; `want` filters sites (e.g. hill only). */
export function spot(state, type, near, maxR = 200, want = () => true) {
  for (let r = 0; r <= maxR; r += 12) {
    for (let a = 0; a < 24; a++) {
      const x = near.x + Math.cos(a / 24 * TAU) * r, y = near.y + Math.sin(a / 24 * TAU) * r;
      const { site } = inspectSite(state, type, x, y);
      if (site && want(site)) return site;
    }
  }
  return null;
}

/** Places a building at a site (or near a point). Returns the slot or null. Settlers' and still closed buildings are put down
 * as if they were open, so drawing tests need no grown keep (the bots ask `hasUnlock` first). */
export function place(state, type, at) {
  const site = at && inspectSite(state, type, at.x, at.y).site ? at : at && spot(state, type, at);
  if (!site) return null;
  if (CONFIG.buildings[type].settler) {
    const id = state.slots.length;
    state.slots.push({ ...inspectSite(state, type, site.x, site.y).site, id, building: newBuilding(state, type) });
    return state.slots[id];
  }
  const castle = { ...state.castle };
  const closed = closedReason(state, type) !== null;
  if (closed) state.castle.stage = CONFIG.castle.stages.length - 1;
  const result = applyAction(state, { type: 'place', building: type, x: site.x, y: site.y });
  if (closed) Object.assign(state.castle, castle);
  return result.ok ? state.slots[result.slot] : null;
}

/** Where a village meets a road: a good place for the wall and its towers. */
export const front = (path) => pointOnPath(path, path.length - CONFIG.placement.frontDistance);
export const count = (state, type) => state.slots.filter(s => s.building?.type === type && !s.building.ruined).length;
// Road ids: every wall rebuilds state.paths, so a kept path object would be stale.
const attacked = (state) => state.wave.attacks.map(({ pathId }) => pathId);
const near = (state, type, p, r) => state.slots.filter(s => s.building?.type === type && Math.hypot(s.x - p.x, s.y - p.y) < r).length;

function rebuild(state) {
  for (const slot of state.slots) if (slot.building?.ruined) applyAction(state, { type: 'rebuild', slot: slot.id });
}

const walled = (state, path) => path.walls.some(({ slot }) => state.slots[slot].building?.type === 'palisade' && !state.slots[slot].building.ruined);

function wallRoads(state, roads = attacked(state)) {
  for (const id of roads) {
    const path = state.paths[id];
    if (path.walls.some(({ slot }) => state.slots[slot].building?.type === 'palisade')) continue;
    // The wall the game suggests: long enough that raiders would rather break it than walk around.
    const line = suggestWallLine(state, id);
    if (!line.reason) applyAction(state, { type: 'buildWallLine', start: line.start, end: line.end });
  }
}

/** Behind the walls, where a planned village keeps its buildings. */
const inside = ({ x, y }) => Math.hypot(x, y) < CONFIG.placement.frontDistance - 8;

/** One more archer tower (or mage tower) for this road; false when no gold or no room is left. The first ones take the ends of its
 * wall (they become its corner towers), then a hill beside the road, then the ground behind the wall. */
function tower(state, id, type = 'archer', depth = 0) {
  const path = state.paths[id];
  const terrain = terrainOf(state);
  if (state.gold < buildCostOf(state, type)) return false;
  const at = front(path);
  const free = (n) => !state.slots.some(s => s.building && s.kind !== 'wall' && Math.hypot(s.x - n.x, s.y - n.y) < 8);
  const corner = wallNodes(state.slots).filter(n => free(n) && Math.hypot(n.x - at.x, n.y - at.y) < 190 && inspectSite(state, type, n.x, n.y).site)
    .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
  if (corner) return Boolean(place(state, type, corner));
  // No corner left: the wall goes on round the village and brings the next one.
  if (depth < 2 && state.night >= 6 && state.castle.stage >= 1 && walled(state, path) && !fortress(state).closed) {
    const next = planRing(state).lines.map(l => ({ l, d: Math.min(...[l.start, l.end].map(p => Math.hypot(p.x - at.x, p.y - at.y))) })).sort((a, b) => a.d - b.d)[0]?.l;
    if (next && state.gold >= next.cost + buildCostOf(state, type) && applyAction(state, { type: 'buildWallLine', start: next.start, end: next.end }).ok) return tower(state, id, type, depth + 1);
  }
  const p = pointOnPath(path, path.length - 195); // behind the wall, where it shoots over it
  const open = !walled(state, path); // a road without a wall keeps its wall place free
  const clear = (s) => inside(s) && (!open || Math.hypot(s.x - at.x, s.y - at.y) >= CONFIG.placement.spacing * 2);
  const onHill = spot(state, type, p, 150, s => clear(s) && siteBonus(terrain, type, s.x, s.y).active);
  return Boolean(place(state, type, onHill ?? spot(state, type, p, 190, clear) ?? spot(state, type, p, 190)));
}

/** Houses line the roads inside the walls, the quiet ones first. */
function houses(state, limit, reserve = 10) {
  const hot = attacked(state);
  const roads = state.paths.map(p => p.id).sort((a, b) => hot.includes(a) - hot.includes(b));
  while (count(state, 'house') < limit && state.gold >= buildCostOf(state, 'house') + reserve) {
    let site = null;
    for (const id of roads) site ??= spot(state, 'house', pointOnPath(state.paths[id], state.paths[id].length - 165), 95, inside);
    if (!place(state, 'house', site ?? spot(state, 'house', { x: -40, y: -170 }, 280, inside) ?? spot(state, 'house', { x: -40, y: -170 }, 280))) break;
  }
}

/** Closes the ring between the gates, wall by wall, while the gold lasts. */
function ring(state, reserve) {
  for (const { start, end, cost } of planRing(state).lines) {
    if (state.gold < cost + reserve) return;
    applyAction(state, { type: 'buildWallLine', start, end });
  }
}

/** Upgrades the buildings of a kind while gold above `reserve` lasts; `near` keeps to those around tonight's roads. */
function upgradeAll(state, type, path, reserve = 0, maxLevel = 3, roads = null) {
  for (const { id, x, y, building } of state.slots) {
    if (building?.type !== type || building.ruined) continue;
    if (roads && !roads.some(r => { const p = front(state.paths[r]); return Math.hypot(p.x - x, p.y - y) < 230; })) continue;
    while (building.level < maxLevel && state.gold >= reserve
      && applyAction(state, { type: 'upgrade', slot: id, path: building.path ?? path }).ok);
  }
}

const COUNCIL_ORDER = ['tax', 'armory', 'trade', 'blessing', 'builders', 'guard', 'spring', 'volleys', 'charter'];
function council(state) {
  // In order: a decree that is next but too dear is saved for, nothing cheaper is taken before it.
  for (const id of COUNCIL_ORDER) {
    const { cost, requires } = CONFIG.council.nodes[id];
    const next = !state.council.decrees[id] && (!requires || state.council.decrees[requires]);
    if (!applyAction(state, { type: 'buyDecree', id }).ok && next && state.council.points < cost) break;
  }
}

/** Sends the squads to tonight's walls, the heaviest attack first and then in turns. */
function send(state) {
  const walls = attacked(state).map(id => state.paths[id]).filter(p => walled(state, p)).map(p => p.walls[0].slot);
  if (!walls.length) return;
  for (let i = 0; i < count(state, 'barracks'); i++) applyAction(state, { type: 'sendSquad', slot: walls[i % walls.length] });
}

/** Secures the roads in `roads` until the morning's protection bar reaches `goal`: wall, towers, stone, better towers, squads. */
function secure(state, roads, goal, reserve = 0) {
  wallRoads(state, roads);
  for (let i = 0; i < 24; i++) {
    const open = state.wave.attacks.map(a => ({ road: a.pathId, p: sideDefence(state, a).protection }))
      .filter(({ road, p }) => roads.includes(road) && p < goal).sort((a, b) => a.p - b.p)[0];
    if (!open || state.gold < reserve) return;
    const { road } = open;
    const before = state.gold;
    if (hasUnlock(state, 'barracks') && count(state, 'barracks') < Math.min(5, 1 + Math.floor(state.night / 3))) place(state, 'barracks', spot(state, 'barracks', { x: 60, y: 130 }, 300, inside) ?? spot(state, 'barracks', { x: 60, y: 130 }, 200));
    if (state.gold !== before) continue;
    if (hasUnlock(state, 'mage') && !near(state, 'mage', front(state.paths[road]), 200) && tower(state, road, 'mage')) continue;
    if (hasUnlock(state, 'master')) upgradeAll(state, 'archer', 'longbow', reserve, 3, [road]);
    if (near(state, 'archer', front(state.paths[road]), 230) >= 3) upgradeAll(state, 'archer', 'longbow', reserve, 2, [road]);
    if (state.gold !== before) continue;
    if (!tower(state, road)) return;
  }
}

function growKeep(state, reserve = 0) {
  const next = nextStage(state);
  return Boolean(next) && state.gold >= next.cost + reserve && applyAction(state, { type: 'upgradeKeep' }).ok;
}

/** A full-grown keep, so tests of single rules find everything open (no settlers). */
export function openAll(state) {
  state.castle.stage = CONFIG.castle.stages.length - 1;
  return state;
}

/** Never builds. */
export const passiveBot = {};

/** Only builds houses and the keep (greedy economy, no defence). */
export const greedyBot = { day(state) { council(state); houses(state, 8); growKeep(state); houses(state, 40); } };

/** The good player: secures tonight's side first, then the rest of the gold goes into houses and the keep, the last days into the boss. */
export const goodBot = {
  day(state) {
    rebuild(state);
    council(state);
    const roads = attacked(state);
    if (state.night === 1) { secure(state, roads, 0.9); houses(state, 9, 0); return; }
    const late = state.night >= 11;
    secure(state, roads, late ? 1 : 0.9);
    houses(state, Math.min(9, 2 + state.night), 0);
    growKeep(state);
    if (state.castle.stage >= 2) houses(state, 7);
    if (state.castle.stage >= 2 && !late) upgradeAll(state, 'house', 'market', 110, 2);
    if (!nextStage(state) || late) { secure(state, roads, 1); upgradeAll(state, 'archer', 'longbow', 0, 3, roads); upgradeAll(state, 'mage', 'fire', 0, 3, roads); }
    if (state.castle.stage >= 1 && state.night >= 4) ring(state, 20);
    send(state);
  },
};

/** One tap on „sichern“ and the ✓ after it, as the game lays it out (main.js secureSide). False when the gold or the room is missing. */
export function cardStep(state, side) {
  const act = (action) => applyAction(state, action).ok;
  if (side.step === 'wall') { const line = secureWallLine(state, side.pathId); return !line.reason && act({ type: 'buildWallLine', start: line.start, end: line.end }); }
  if (side.step === 'close') { const line = closeLeak(state, side.pathId); return Boolean(line) && state.gold >= line.cost && act({ type: 'buildWallLine', start: line.start, end: line.end }); }
  if (side.step === 'upgrade') { const b = state.slots[side.slot].building; return act({ type: 'upgrade', slot: side.slot, path: b.path ?? Object.keys(CONFIG.upgrades[b.type])[0] }); }
  if (side.step === 'barracks') return Boolean(place(state, 'barracks', spot(state, 'barracks', { x: 60, y: 130 }, 300, inside) ?? spot(state, 'barracks', { x: 60, y: 130 }, 300)));
  const site = secureTowerSite(state, side.pathId);
  return Boolean(site) && act({ type: 'place', building: 'archer', x: site.x, y: site.y });
}

/** The player of the Gegenprobe: he only follows the morning card. „Sichern“ until every side holds or the gold is gone, then
 * „ausbauen“ (the next stage, or a house) while the gold lasts; the council in the bot's order, one barracks, squads to tonight's walls. */
export const cardBot = () => ({
  day(state) {
    rebuild(state);
    council(state);
    const skip = []; // what just failed (no room, no gold after all): the player tries the next thing the card offers
    for (let i = 0; i < 60; i++) {
      const c = morningChoice(state);
      const advice = advise(state, c, skip);
      if (!advice) break;
      let done;
      if (advice === 'secure') done = cardStep(state, c.sides.filter(s => !s.safe).sort((a, b) => a.protection - b.protection)[0]);
      else if (advice === 'boss') done = cardStep(state, c.boss);
      else {
        const before = count(state, 'house');
        const { kind } = growStep(state.gold, c.grow, c.house);
        if (kind === 'keep') done = growKeep(state);
        else if (kind === 'market') done = applyAction(state, { type: 'upgrade', slot: c.house.slot, path: 'market' }).ok;
        else { houses(state, before + 1, 0); done = count(state, 'house') > before; }
      }
      if (!done) skip.push(advice);
    }
    send(state);
  },
});

/** Ignores where the enemy comes from tonight: the same defence and economy, but on one fixed road (the one of the first night). */
export const blindBot = {
  day(state) {
    rebuild(state);
    council(state);
    const home = [state.homeRoad ??= attacked(state)[0]];
    wallRoads(state, home);
    while (near(state, 'archer', front(state.paths[home[0]]), 230) < Math.min(5, 1 + state.night) && tower(state, home[0]));
    houses(state, 2 + state.night, 0);
    growKeep(state);
  },
};

/** Only defends: every coin goes into tonight's roads and houses, the keep stays a Holzturm. */
export const defendBot = {
  day(state) {
    rebuild(state);
    council(state);
    const roads = attacked(state);
    secure(state, roads, state.night === 1 ? 0.9 : 1);
    houses(state, Math.min(8, 2 + state.night), 0);
    upgradeAll(state, 'archer', 'longbow', 0, 3, roads);
    upgradeAll(state, 'house', 'market', 60, 2);
  },
};
