// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { inspectSite } from './placement.js';
import { planWallLine, lineMates, lineReason } from './wall-line.js';
import { CONFIG } from '../config.js';
import { startNight } from './day.js';
import { buildPaths } from './map.js';
import { groundAt, terrainOf } from './terrain.js';
import { buildCostOf, rebuildCostOf, refitCostOf, maxHpOf, castleMaxHp, upgradeOptions } from './rules.js';
import { councilReason } from './council.js';
import { onBarracksBuilt, refreshTroopHp } from './troops.js';
import { finishBattle } from './state.js';
import { buildingNight } from './campaign.js';

const fail = (reason) => ({ ok: false, reason });
// An emptied site keeps its id so saves and running reports stay valid; reuse it.
const freeId = (state) => state.slots.find(s => !s.building)?.id ?? state.slots.length;
function newBuilding(state, type) {
  const hp = maxHpOf(state, type);
  return { type, level: 1, path: null, hp, maxHp: hp, cd: 0, hit: 0, ruined: false, since: state.night }; // since: lanes wear in (landscape.js)
}
/** Kronland opens buildings night by night; null when this one is open. */
function closedReason(state, type) {
  const night = buildingNight(state, type);
  return state.night < night ? CONFIG.buildings[type].name + ' öffnet sich vor Nacht ' + night + '.' : null;
}

/** Base cost (without realm modifiers) – kept for tests and simple callers. */
export function buildCost(type) {
  return CONFIG.buildings[type].cost;
}

export function rebuildCost(type) {
  return Math.ceil(CONFIG.buildings[type].cost * CONFIG.economy.rebuildFactor);
}

const roads = (state) => buildPaths(terrainOf(state), state.slots);

/** Why troops of this barracks cannot hold (x, y), or null. */
export function rallyReason(state, slot, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'Wähle einen Ort auf der Karte.';
  if (Math.hypot(x - slot.x, y - slot.y) > CONFIG.troops.rallyRange) return 'Zu weit von der Kaserne.';
  const ground = groundAt(terrainOf(state), x, y);
  if (ground === 'water' || ground === 'rock' || ground === 'forest') return 'Truppen brauchen offenen Boden.';
  return null;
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
  if (!Array.isArray(points) || points.length < 2 || points.length > maxCorners + 2) return { reason: 'Ziehe eine Mauer mit höchstens ' + maxCorners + ' Ecken.', at: 0 };
  const trial = structuredClone(state);
  const lines = [];
  for (let i = 1; i < points.length; i++) {
    const plan = planWallLine(trial, points[i - 1], points[i]);
    const result = plan.reason ? plan : applyAction(trial, { type: 'buildWallLine', start: plan.start, end: plan.end });
    if (result.reason) return { reason: result.reason, at: i - 1 };
    lines.push(plan);
  }
  return { lines, cost: state.gold - trial.gold };
}

export function applyAction(state, action) {
  if (!action || typeof action !== 'object') return fail('Ungültige Aktion');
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
      if (closedReason(state, type)) return fail(closedReason(state, type));
      const { site, reason } = inspectSite(state, type, action.x, action.y);
      if (reason) return fail(reason);
      if (state.slots.filter(s => s.building).length >= CONFIG.placement.maxBuildings) return fail('Dein Dorf hat die Baugrenze erreicht.');
      const cost = buildCostOf(state, type);
      if (state.gold < cost) return fail('Nicht genug Gold');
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
      if (!building || building.ruined) return fail('Wähle ein intaktes Gebäude.');
      const { site, reason } = inspectSite(state, building.type, action.x, action.y, slot.id);
      if (reason) return fail(reason);
      const cost = Math.ceil(buildCostOf(state, building.type) * CONFIG.placement.moveFactor);
      if (state.gold < cost) return fail('Nicht genug Gold.');
      state.gold -= cost;
      clearWallLine(state, slot);
      delete slot.rally;
      building.since = state.night; // a new lane to the new place
      const dx = site.x - slot.x, dy = site.y - slot.y;
      Object.assign(slot, site);
      for (const troop of state.troops) if (troop.home === slot.id) {
        troop.x += dx; troop.y += dy; troop.postX += dx; troop.postY += dy;
      }
      state.paths = roads(state);
      return { ok: true, slot: slot.id };
    }
    case 'demolish': {
      if (state.phase !== 'day') return fail('Reiße Gebäude am Tag ab.');
      const slot = slotFrom(state, action.slot);
      const building = slot?.building;
      if (!building) return fail('Wähle ein Gebäude.');
      const refund = building.ruined ? 0 : Math.floor(CONFIG.buildings[building.type].cost * CONFIG.placement.refundFactor);
      slot.building = null;
      clearWallLine(state, slot);
      if (building.type === 'barracks') state.troops = state.troops.filter(troop => troop.home !== slot.id);
      state.paths = roads(state);
      state.gold += refund;
      refreshMaxHp(state);
      return { ok: true, refund };
    }
    case 'refit': {
      if (state.phase !== 'day') return fail('Rüste am Tag um.');
      const slot = slotFrom(state, action.slot);
      const building = slot?.building;
      if (!building || building.ruined || building.level < 2) return fail('Wähle ein intaktes Gebäude ab Stufe 2.');
      const paths = CONFIG.upgrades[building.type];
      if (!Object.hasOwn(paths, action.path) || action.path === building.path) return fail('Wähle den anderen Pfad.');
      const reason = lineReason(state, slot);
      if (reason) return fail(reason);
      const mates = lineMates(state, slot);
      const cost = refitCostOf(building, action.path) * mates.length;
      if (state.gold < cost) return fail('Nicht genug Gold.');
      state.gold -= cost;
      for (const mate of mates) mate.building.path = action.path;
      refreshMaxHp(state);
      if (building.type === 'barracks') refreshTroopHp(state, slot);
      return { ok: true };
    }
    case 'upgrade': {
      if (state.phase !== 'day') return fail('Upgrades gehen nur bei Tag');
      const slot = slotFrom(state, action.slot);
      const b = slot?.building;
      if (!b || b.ruined) return fail('Wähle ein intaktes Gebäude');
      if (b.level >= 3) return fail('Dieses Gebäude hat bereits Stufe 3');
      const option = upgradeOptions(state, b).find((entry) => entry.path === action.path);
      if (!option) return fail('Wähle einen verfügbaren Pfad');
      const reason = lineReason(state, slot);
      if (reason) return fail(reason);
      const mates = lineMates(state, slot);
      const cost = option.cost * mates.length;
      if (state.gold < cost) return fail('Nicht genug Gold');
      state.gold -= cost;
      for (const { building } of mates) { building.level = option.level; building.path = option.path; }
      refreshMaxHp(state);
      if (b.type === 'barracks') refreshTroopHp(state, slot);
      return { ok: true };
    }
    case 'rebuild': {
      if (state.phase !== 'day') return fail('Wiederaufbau geht nur bei Tag');
      const slot = slotFrom(state, action.slot);
      const b = slot?.building;
      if (!b || !b.ruined) return fail('Hier ist keine Ruine');
      const cost = rebuildCostOf(state, b.type, b.level, b.path);
      if (state.gold < cost) return fail('Nicht genug Gold');
      state.gold -= cost;
      b.ruined = false;
      b.maxHp = maxHpOf(state, b.type, b.level, b.path);
      b.hp = b.maxHp;
      refreshMaxHp(state);
      return { ok: true };
    }
    case 'setRally': {
      // Troops of this barracks hold the marked point at night. Without coordinates the point is removed.
      if (state.phase !== 'day') return fail('Setze den Sammelpunkt am Tag.');
      const slot = slotFrom(state, action.slot);
      if (slot?.building?.type !== 'barracks' || slot.building.ruined) return fail('Wähle eine intakte Kaserne.');
      if (action.x === undefined) { delete slot.rally; return { ok: true }; }
      const reason = rallyReason(state, slot, action.x, action.y);
      if (reason) return fail(reason);
      slot.rally = { x: action.x, y: action.y };
      return { ok: true };
    }
    case 'startNight': {
      if (state.phase !== 'day') return fail('Die Nacht läuft schon');
      startNight(state);
      return { ok: true };
    }
    case 'skipNight': {
      if (state.phase !== 'night') return fail('Du kannst nur eine laufende Nacht überspringen.');
      if (!finishBattle(state)) return fail('Der Angriff dauert an. Du kannst weiter zusehen.');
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
      return fail(`Unbekannte Aktion: ${action.type}`);
  }
}

/** Resource buildings change max HP right away (by day); current HP scales along. */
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
