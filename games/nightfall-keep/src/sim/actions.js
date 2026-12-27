// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason } with a sentence for the player from texts.js.
import { inspectSite } from './placement.js';
import { planWallLine } from './wall-line.js';
import { housesAside, wallRuns } from './wall-shape.js';
import { CONFIG } from '../config.js';
import { startNight } from './day.js';
import { buildPaths } from './map.js';
import { isOpen, buildRadius, terrainOf } from './terrain.js';
import { buildCostOf, rebuildCostOf, maxHpOf, castleMaxHp, upgradeOptions, wallLevel } from './rules.js';
import { councilReason } from './council.js';
import { barracksSlots, freeSquads, guardKeep, onBarracksBuilt, postSquad, refreshTroopHp, sectionOf, squadFor } from './troops.js';
import { finishBattle } from './state.js';
import { closedReason, nextStage, settlerSite, upgradeClosed } from './keep.js';
import { TEXT } from '../texts.js';

const fail = (reason) => ({ ok: false, reason });
// An emptied site keeps its id so saves and running reports stay valid; reuse it.
const freeId = (state) => state.slots.find(s => !s.building)?.id ?? state.slots.length;
export function newBuilding(state, type) {
  const level = type === 'palisade' ? wallLevel(state) : 1;
  const hp = maxHpOf(state, type, level);
  return { type, level, path: null, hp, maxHp: hp, cd: 0, hit: 0, ruined: false, since: state.night }; // since: lanes wear in (landscape.js)
}
/** v0.154: the keep's new stage brings settlers. They build on free ground off the roads; the older settlers' buildings grow a level. */
export function settle(state, stage) {
  const terrain = terrainOf(state);
  for (const { building } of state.slots) {
    if (!building || !CONFIG.buildings[building.type].settler || building.ruined || building.level >= 3) continue;
    building.level += 1;
    building.path = CONFIG.settlers[building.type][0];
    building.hp = building.maxHp = maxHpOf(state, building.type, building.level, building.path);
  }
  for (const type of CONFIG.castle.stages[stage].settlers ?? []) {
    const free = (x, y) => (type !== 'farm' || isOpen(terrain, x, y)) && Boolean(inspectSite(state, type, x, y).site);
    const site = settlerSite(state, free, buildRadius(state));
    if (!site) continue;
    const id = freeId(state);
    state.slots[id] = { ...inspectSite(state, type, site.x, site.y).site, id, building: newBuilding(state, type) };
  }
}

const roads = (state) => buildPaths(terrainOf(state), state.slots);

/** A building moves, its squad moves with it. */
export function moveHome(state, slot, x, y) {
  const dx = x - slot.x, dy = y - slot.y;
  slot.x = x; slot.y = y;
  for (const troop of state.troops) if (troop.home === slot.id) {
    troop.x += dx; troop.y += dy; troop.postX += dx; troop.postY += dy;
  }
}

function clearWallLine(state, slot) {
  for (const id of slot.wallLine?.parts ?? []) {
    if (state.slots[id]) delete state.slots[id].wallLine;
  }
}

function slotFrom(state, id) {
  return Number.isInteger(id) ? state.slots[id] : undefined;
}

/** Read-only: a drawn wall with corners (`points`, world), piece by piece on a copy of the state.
 * Returns { lines, cost } with one planWallLine result per piece, or { reason, at } with the first piece that cannot stand. */
export function planWallPath(state, points) {
  const { maxCorners } = CONFIG.placement.wallLine;
  if (!Array.isArray(points) || points.length < 2 || points.length > maxCorners + 2) return { reason: TEXT.no.corners(maxCorners), at: 0 };
  const trial = structuredClone(state);
  const lines = [];
  for (let i = 1; i < points.length; i++) {
    // A piece over water or past a house stands as several walls; what is too small to stand is left out.
    const runs = wallRuns(trial, points[i - 1], points[i]);
    let built = 0, reason = null;
    for (const run of runs.length ? runs : [{ start: points[i - 1], end: points[i] }]) {
      const plan = planWallLine(trial, run.start, run.end);
      const result = plan.reason ? plan : applyAction(trial, { type: 'buildWallLine', start: plan.start, end: plan.end });
      if (result.reason) { reason ??= result.reason; continue; }
      lines.push(plan); built++;
    }
    if (!built) return { reason, at: i - 1 };
  }
  return { lines, cost: state.gold - trial.gold };
}

export function applyAction(state, action) {
  if (!action || typeof action !== 'object') return fail(TEXT.no.action);
  switch (action.type) {
    case 'buildWallPath': {
      // All pieces or none: the plan has built them on a copy.
      const plan = planWallPath(state, action.points);
      if (plan.reason) return fail(plan.reason);
      const slots = plan.lines.flatMap(({ start, end }) => applyAction(state, { type: 'buildWallLine', start, end }).slots);
      return { ok: true, slot: slots[0], slots, cost: plan.cost };
    }
    case 'buildWallLine': {
      if (closedReason(state, 'palisade')) return fail(closedReason(state, 'palisade'));
      const plan = planWallLine(state, action.start, action.end);
      if (plan.reason) return fail(plan.reason);
      for (const { slot, x, y } of housesAside(state, plan.start, plan.end)) moveHome(state, slot, x, y);
      const ids = [];
      if (plan.ring) {
        // A ring wall stands off the roads: no road site, so it is put down here and not by 'place'.
        const id = freeId(state);
        state.slots[id] = { ...plan.sites[0], id, building: newBuilding(state, 'palisade') };
        state.stats.built += 1;
        ids.push(id);
      } else {
        state.gold += plan.sites.length * buildCostOf(state, 'palisade'); // each part is paid below; the line costs plan.cost
        for (const site of plan.sites) {
          const result = applyAction(state, { type: 'place', building: 'palisade', x: site.x, y: site.y });
          if (!result.ok) return result;
          ids.push(result.slot);
        }
      }
      for (const id of ids) state.slots[id].wallLine = { start: plan.start, end: plan.end, parts: ids };
      state.gold -= plan.cost;
      state.paths = roads(state);
      return { ok: true, slot: ids[0], slots: ids };
    }
    case 'place': {
      const type = action.building;
      if (CONFIG.buildings[type]?.settler) return fail(TEXT.no.settlers);
      if (closedReason(state, type)) return fail(closedReason(state, type));
      if (type === 'barracks' && barracksSlots(state).length >= CONFIG.troops.maxSquads) return fail(TEXT.no.squads);
      const { site, reason } = inspectSite(state, type, action.x, action.y);
      if (reason) return fail(reason);
      if (state.slots.filter(s => s.building).length >= CONFIG.placement.maxBuildings) return fail(TEXT.no.full);
      const cost = buildCostOf(state, type);
      if (state.gold < cost) return fail(TEXT.no.gold(cost - state.gold));
      state.gold -= cost;
      const id = freeId(state);
      const slot = { ...site, id, building: newBuilding(state, type) };
      state.slots[id] = slot;
      state.stats.built += 1;
      if (type === 'barracks') onBarracksBuilt(state, slot);
      refreshMaxHp(state);
      state.paths = roads(state);
      return { ok: true, slot: id };
    }
    case 'relocate': {
      const slot = slotFrom(state, action.slot);
      const building = slot?.building;
      if (!building || building.ruined) return fail(TEXT.no.intact);
      const { site, reason } = inspectSite(state, building.type, action.x, action.y, slot.id);
      if (reason) return fail(reason);
      const cost = Math.ceil(buildCostOf(state, building.type) * CONFIG.placement.moveFactor);
      if (state.gold < cost) return fail(TEXT.no.gold(cost - state.gold));
      state.gold -= cost;
      clearWallLine(state, slot);
      delete slot.post;
      building.since = state.night; // a new lane to the new place
      moveHome(state, slot, site.x, site.y);
      Object.assign(slot, site);
      state.paths = roads(state);
      return { ok: true, slot: slot.id };
    }
    case 'demolish': {
      if (state.phase !== 'day') return fail(TEXT.no.byDay);
      const slot = slotFrom(state, action.slot);
      const building = slot?.building;
      if (!building) return fail(TEXT.no.building);
      if (CONFIG.buildings[building.type].settler) return fail(TEXT.no.settlersHome);
      const refund = building.ruined ? 0 : Math.floor(CONFIG.buildings[building.type].cost * CONFIG.placement.refundFactor);
      slot.building = null;
      clearWallLine(state, slot);
      if (building.type === 'barracks') state.troops = state.troops.filter(troop => troop.home !== slot.id);
      state.paths = roads(state);
      state.gold += refund;
      refreshMaxHp(state);
      return { ok: true, refund };
    }
    case 'upgrade': {
      if (state.phase !== 'day') return fail(TEXT.no.byDay);
      const slot = slotFrom(state, action.slot);
      const b = slot?.building;
      if (!b || b.ruined) return fail(TEXT.no.intact);
      if (b.type === 'palisade') return fail(TEXT.no.wallGrows);
      if (b.level >= 3) return fail(TEXT.no.top);
      const option = upgradeOptions(state, b).find((entry) => entry.path === action.path);
      if (!option) return fail(TEXT.no.path);
      const closed = upgradeClosed(state, option.level);
      if (closed) return fail(closed);
      if (state.gold < option.cost) return fail(TEXT.no.gold(option.cost - state.gold));
      state.gold -= option.cost;
      b.level = option.level; b.path = option.path;
      refreshMaxHp(state);
      if (b.type === 'barracks') refreshTroopHp(state, slot);
      return { ok: true };
    }
    case 'rebuild': {
      if (state.phase !== 'day') return fail(TEXT.no.byDay);
      const slot = slotFrom(state, action.slot);
      const b = slot?.building;
      if (!b || !b.ruined) return fail(TEXT.no.noRuin);
      const cost = rebuildCostOf(state, b.type, b.level, b.path);
      if (state.gold < cost) return fail(TEXT.no.gold(cost - state.gold));
      state.gold -= cost;
      b.ruined = false;
      b.maxHp = maxHpOf(state, b.type, b.level, b.path);
      b.hp = b.maxHp;
      refreshMaxHp(state);
      return { ok: true };
    }
    case 'upgradeKeep': {
      if (state.phase !== 'day') return fail(TEXT.no.byDay);
      const next = nextStage(state);
      if (!next) return fail(TEXT.no.keepTop);
      if (state.gold < next.cost) return fail(TEXT.no.gold(next.cost - state.gold));
      state.gold -= next.cost;
      state.castle.stage = next.stage;
      for (const { building } of state.slots) if (building?.type === 'palisade') building.level = wallLevel(state); // the whole ring, ruins too
      refreshMaxHp(state);
      settle(state, next.stage);
      state.paths = roads(state); // new houses can close a way around a wall
      return { ok: true, stage: next.stage };
    }
    case 'sendSquad': {
      // The nearest free squad runs to this wall section and holds it.
      if (state.phase !== 'day' && state.phase !== 'night') return fail(TEXT.no.action);
      const section = Number.isInteger(action.slot) ? sectionOf(state, action.slot) : null;
      if (section === null) return fail(TEXT.no.wall);
      const { squad, reason } = squadFor(state, section);
      if (reason) return fail(reason);
      postSquad(state, squad, section);
      return { ok: true, squad: squad.id, section };
    }
    case 'defendKeep': {
      // Every free squad runs to the keep (when the walls have fallen or the enemy flew over them).
      if (state.phase !== 'day' && state.phase !== 'night') return fail(TEXT.no.action);
      if (!barracksSlots(state).length) return fail(TEXT.no.noSquad);
      const squads = guardKeep(state);
      if (!squads) return fail(freeSquads(state).length ? TEXT.no.squadsAtKeep : TEXT.no.squadBusy);
      return { ok: true, squads };
    }
    case 'startNight': {
      if (state.phase !== 'day') return fail(TEXT.no.nightRuns);
      startNight(state);
      return { ok: true };
    }
    case 'skipNight': {
      if (state.phase !== 'night') return fail(TEXT.no.notNight);
      if (!finishBattle(state)) return fail(TEXT.no.stillFighting);
      return { ok: true };
    }
    case 'buyDecree': {
      const reason = councilReason(state, action.id);
      if (reason) return fail(reason);
      const node = CONFIG.council.nodes[action.id];
      state.council.points -= node.cost;
      state.council.decrees[action.id] = true;
      if (action.id === 'blessing') state.council.mana = node.startMana;
      return { ok: true };
    }
    default:
      return fail(TEXT.no.action);
  }
}

/** A new keep stage changes its LP right away; current LP scale along. */
function refreshMaxHp(state) {
  for (const s of state.slots) {
    const b = s.building;
    if (!b || b.ruined) continue;
    const m = maxHpOf(state, b.type, b.level, b.path);
    if (m !== b.maxHp) { b.hp = Math.max(1, Math.round(b.hp * (m / b.maxHp))); b.maxHp = m; }
  }
  const cm = castleMaxHp(state);
  if (cm !== state.castle.maxHp) {
    state.castle.hp = Math.max(1, Math.round(state.castle.hp * (cm / state.castle.maxHp)));
    state.castle.maxHp = cm;
  }
}
