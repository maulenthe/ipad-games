// Test helpers: run nights headlessly and simple bot strategies for balancing tests.
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { pointOnPath } from '../src/sim/map.js';
import { inspectSite } from '../src/sim/placement.js';
import { siteBonus, siteExists, terrainOf } from '../src/sim/terrain.js';
import { buildCostOf } from '../src/sim/rules.js';
import { detourCorner } from '../src/sim/detour.js';
import { planRing } from '../src/sim/ring-plan.js';

export const DT = 1 / CONFIG.sim.tickRate;
const MAX_NIGHT_SECONDS = 600;
const TAU = Math.PI * 2;
const WALL_HALF = 100;

/** Runs the current night until morning, victory or defeat. */
export function runNight(state, onTick) {
  const r = applyAction(state, { type: 'startNight' });
  if (!r.ok) throw new Error(r.reason);
  for (let i = 0; i < MAX_NIGHT_SECONDS / DT && state.phase === 'night'; i++) {
    onTick?.(state);
    step(state, DT);
  }
  if (state.phase === 'night') throw new Error('Nacht endet nicht');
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

/** Places a building at a site (or near a point). Returns the slot or null. */
export function place(state, type, at) {
  const site = at && inspectSite(state, type, at.x, at.y).site ? at : at && spot(state, type, at);
  if (!site) return null;
  const result = applyAction(state, { type: 'place', building: type, x: site.x, y: site.y });
  return result.ok ? state.slots[result.slot] : null;
}

/** Where a village meets a road: a good place for the wall and its towers. */
export const front = (path) => pointOnPath(path, path.length - 190);
export const count = (state, type) => state.slots.filter(s => s.building?.type === type && !s.building.ruined).length;
// Tonight's roads, and a new road of the second act one day before it opens (its sign says so).
const attacked = (state) => [...state.wave.attacks.map(({ pathId }) => state.paths[pathId]),
  ...state.paths.filter(p => p.opens === state.night + 1)];
const near = (state, type, p, r) => state.slots.filter(s => s.building?.type === type && Math.hypot(s.x - p.x, s.y - p.y) < r).length;

function rebuild(state) {
  for (const slot of state.slots) if (slot.building?.ruined) applyAction(state, { type: 'rebuild', slot: slot.id });
}

function wallRoads(state) {
  for (const path of attacked(state)) {
    if (path.walls.some(({ slot }) => state.slots[slot].building?.type === 'palisade')) continue;
    // Long enough that raiders would rather break it than walk around.
    const p = front(path);
    const h = WALL_HALF;
    applyAction(state, { type: 'buildWallLine', start: { x: p.x - p.uy * h, y: p.y + p.ux * h }, end: { x: p.x + p.uy * h, y: p.y - p.ux * h } });
  }
}

function towers(state, perRoad) {
  const terrain = terrainOf(state);
  for (const path of attacked(state)) {
    const p = front(path);
    // A road without a wall keeps its wall place free (wallRoads crosses the road at `front`).
    const open = !path.walls.some(({ slot }) => state.slots[slot].building?.type === 'palisade');
    const clear = (s) => !open || Math.hypot(s.x - p.x, s.y - p.y) >= CONFIG.placement.spacing;
    for (let i = near(state, 'archer', p, 200); i < perRoad && state.gold >= buildCostOf(state, 'archer'); i++) {
      const onHill = spot(state, 'archer', p, 170, s => clear(s) && siteBonus(terrain, 'archer', s.x, s.y).active);
      if (!place(state, 'archer', onHill ?? spot(state, 'archer', p, 170, clear))) break;
    }
    const { shieldbearer, shaman } = state.wave.attacks.find(a => a.pathId === path.id)?.counts ?? {};
    if ((shieldbearer || (shaman && state.night > 6)) && !near(state, 'mage', p, 170)) place(state, 'mage', spot(state, 'mage', p, 150));
  }
}

function houses(state, limit) {
  while (count(state, 'house') < limit && state.gold >= buildCostOf(state, 'house') + 10) {
    if (!place(state, 'house', spot(state, 'house', { x: -40, y: -140 }, 280))) break;
  }
}

function upgradeAll(state, type, path, reserve = 0) {
  for (const { id, building } of state.slots) {
    if (building?.type !== type || building.ruined) continue;
    while (building.level < 3 && state.gold >= reserve
      && applyAction(state, { type: 'upgrade', slot: id, path: building.path ?? path }).ok);
  }
}

/** Kronland opens buildings night by night; tests of single rules open them all. */
export function openAll(state) {
  for (const { night } of CONFIG.campaigns[state.campaign].lessons ?? []) state.night = Math.max(state.night, night);
  return state;
}

/** Never builds. */
export const passiveBot = {};

/** Only builds houses (greedy economy, no defence). */
export const greedyBot = { day(state) { houses(state, 40); } };

/** A sensible village: a wall across every attacked road, towers on the hills beside it, houses behind. */
export const villageBot = {
  day(state) {
    rebuild(state);
    council(state);
    towers(state, 1);
    wallRoads(state);
    if (state.night <= 2) houses(state, 2);
    towers(state, Math.min(3, state.night + 1));
    houses(state, Math.min(8, 2 * state.night));
    if (state.night > 3) { upgradeAll(state, 'archer', 'longbow', 60); upgradeAll(state, 'palisade', 'stone', 40); }
  },
};

/** The wall mistake (Gesellschafter 20.12.): the same good village, but no wall across the roads. */
export const noWallBot = {
  day(state) {
    rebuild(state);
    council(state);
    towers(state, 1);
    if (state.night <= 2) houses(state, 2);
    towers(state, Math.min(3, state.night + 1));
    houses(state, Math.min(8, 2 * state.night));
    if (state.night > 3) upgradeAll(state, 'archer', 'longbow', 60);
    siegeExtras(state);
  },
};

const COUNCIL_ORDER = ['tax', 'armory', 'trade', 'blessing', 'builders', 'guard', 'spring', 'volleys', 'charter'];
function council(state) {
  for (const id of COUNCIL_ORDER) if (applyAction(state, { type: 'buyDecree', id }).reason === 'Nicht genug Kronpunkte') break;
}

/** The village for a long map: in the second act (siege) it adds towers (up to eight per road) before more houses. */
export const siegeBot = {
  day(state) {
    villageBot.day(state);
    siegeExtras(state);
  },
};

function siegeExtras(state) {
    if (state.night <= 6) return;
    towers(state, Math.min(8, 1 + Math.floor(state.night / 3)));
    houses(state, Math.min(12, state.night));
    upgradeAll(state, 'archer', 'longbow', 60);
    keep(state, 120);
}

/** NK-091: with gold to spare the village raises its keep (mason at the rocks, then Burgbau): more castle HP, more ground. */
function keep(state, reserve) {
  if (!count(state, 'mason') && state.gold >= buildCostOf(state, 'mason') + reserve && siteExists(terrainOf(state), 'mason')) {
    const [x, y] = terrainOf(state).rocks[0];
    place(state, 'mason', spot(state, 'mason', { x, y }, 260));
  }
  upgradeAll(state, 'mason', 'keep', reserve);
}

/** Troops instead of towers: walls, barracks near the keep, and every day the rally points move to the attacked roads. */
export const troopBot = {
  day(state) {
    rebuild(state);
    council(state);
    // Balance 10.12.: in the siege enemies get tougher, so the wall and the knights come before more barracks.
    if (state.night > 5) { upgradeAll(state, 'palisade', 'stone'); upgradeAll(state, 'barracks', 'knights'); }
    const want = Math.min(state.night > 6 ? 9 : 6, state.night + 1);
    while (count(state, 'barracks') < want && state.gold >= buildCostOf(state, 'barracks')) {
      if (!place(state, 'barracks', spot(state, 'barracks', { x: 60, y: 90 }, 160))) break;
    }
    wallRoads(state);
    const roads = attacked(state);
    state.slots.filter(s => s.building?.type === 'barracks').forEach((slot, i) => {
      const road = roads[i % roads.length];
      const post = pointOnPath(road, road.length - 150);
      applyAction(state, { type: 'setRally', slot: slot.id, x: post.x, y: post.y });
    });
    if (state.night <= 2) houses(state, 2);
    houses(state, Math.min(state.night > 6 ? 12 : 8, 2 * state.night));
    if (state.night > 2) { upgradeAll(state, 'barracks', 'knights', 40); upgradeAll(state, 'palisade', 'stone', 40); }
    if (state.night > 3 && count(state, 'farm') < 3) place(state, 'farm', spot(state, 'farm', { x: 40, y: 140 }, 260));
  },
};

/** Steinkrone: one tower and a wall per road first, then the mason who raises the keep to level 3. */
export const citadelBot = {
  day(state) {
    rebuild(state);
    wallRoads(state);
    towers(state, 1);
    if (state.night >= 2 && !count(state, 'mason')) {
      const [x, y] = terrainOf(state).rocks[0];
      place(state, 'mason', spot(state, 'mason', { x, y }, 260));
    }
    upgradeAll(state, 'mason', 'keep');
    siegeBot.day(state);
  },
};

/** NK-088: the siege village that also closes its ring. Every way around a wall gets a ring wall
 * from the nearest wall end out past the far corner of that way, until wolves find no way left. */
export const ringBot = {
  day(state) {
    siegeBot.day(state);
    if (state.night < 2) return;
    for (let i = 0; i < 4 && closeRing(state); i++);
  },
};

function closeRing(state) {
  let built = false;
  for (const path of state.paths) {
    for (const wall of path.walls) {
      if (!wall.detour || wall.detour.extra > CONFIG.enemies.wolf.detour) continue;
      const corner = detourCorner(state.slots[wall.slot], wall.detour);
      const ends = state.slots.flatMap(s => (s.building && s.wallLine ? [s.wallLine.start, s.wallLine.end] : []));
      const end = ends.reduce((a, b) => (Math.hypot(b.x - corner.x, b.y - corner.y) < Math.hypot(a.x - corner.x, a.y - corner.y) ? b : a));
      const dx = corner.x - end.x, dy = corner.y - end.y, gap = Math.hypot(dx, dy) || 1;
      built = [2, 1.5, 1].some(k => {
        const len = Math.min(CONFIG.placement.wallLine.maxLength - 20, gap * k);
        return applyAction(state, { type: 'buildWallLine', start: end, end: { x: end.x + dx / gap * len, y: end.y + dy / gap * len } }).ok;
      }) || built;
    }
  }
  return built;
}

/** NK-126 "Vom Dorf zur Festung": the siege village that grows its keep early – mason at the rocks from night 3, Burgbau as soon as the gold is there. */
export const keepBot = {
  day(state) {
    if (state.night >= 3) keep(state, 40);
    siegeBot.day(state);
  },
};

/** NK 3.0 point 4 "Die Mauer macht die Festung": the siege village that closes its ring from night 3,
 * one planned wall after the other while the gold lasts, before the towers of the second act. */
export const fortressBot = {
  day(state) {
    villageBot.day(state);
    if (state.night >= 3) {
      for (let i = 0; i < 12; i++) {
        const [line] = planRing(state).lines;
        if (!line || state.gold < line.cost) break;
        if (!applyAction(state, { type: 'buildWallLine', start: line.start, end: line.end }).ok) break;
      }
    }
    siegeExtras(state);
  },
};
