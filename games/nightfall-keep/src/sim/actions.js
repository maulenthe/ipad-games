// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { inspectSite } from './placement.js';
import { CONFIG } from '../config.js';
import { startNight } from './day.js';
import { buildPaths } from './map.js';
import { planNight } from './waves.js';
import { buildingDef, buildCostOf, buildRequirement, rebuildCostOf, maxHpOf, castleMaxHp, conquestCost, isFrontier, upgradeOptions } from './rules.js';
import { councilReason, hasDecree } from './council.js';
import { onBarracksBuilt, spendTroops, refreshTroopHp } from './troops.js';
import { finishBattle } from './state.js';

const fail = (reason) => ({ ok: false, reason });

/** Base cost (without realm modifiers) – kept for tests and simple callers. */
export function buildCost(type) {
  return CONFIG.buildings[type].cost;
}

export function rebuildCost(type) {
  return Math.ceil(CONFIG.buildings[type].cost * CONFIG.economy.rebuildFactor);
}

/** Building types a slot accepts. */
export function buildOptions(slot) {
  return Object.keys(CONFIG.buildings).filter((t) => {
    const def = CONFIG.buildings[t];
    return def.slot === slot.kind && (slot.kind !== 'feature' || def.feature === slot.feature);
  });
}

/** What conquering a region would cost and bring; reason is set if it is not possible now. */
export function conquestInfo(state, region) {
  const cost = conquestCost(region);
  const nextApproaches = state.regions.filter((area) => area.parent === region.id && !area.owned).map((area) => area.name);
  const info = { cost, loot: CONFIG.conquest.loot[region.ring] || 0, nextApproaches, newFronts: nextApproaches.length - 1, slots: 0, reason: null };
  for (const s of state.slots) if (s.regionId === region.id && s.kind === 'build') info.slots++;
  if (state.phase !== 'day') info.reason = 'Erobern geht nur bei Tag';
  else if (region.owned) info.reason = 'Diese Region gehört schon zu deinem Reich';
  else if (!isFrontier(state, region)) info.reason = 'Erobere zuerst eine angrenzende Region';
  else if (state.troops.length < cost.troops) info.reason = `Du brauchst ${cost.troops} Truppen. Baue eine Kaserne.`;
  else if (state.gold < cost.gold) info.reason = 'Nicht genug Gold';
  return info;
}

export function conquestBenefits(state, region) {
  if (!region.feature) return null;
  const building = Object.keys(CONFIG.buildings).find((type) => CONFIG.buildings[type].feature === region.feature);
  if (!building) return null;
  const after = { ...state, slots: [...state.slots, { building: { type: building, level: 1, path: null, ruined: false } }] };
  return {
    building,
    cost: buildCostOf(state, building),
    income: buildingDef(building).income ?? 0,
    palisadeCost: [buildCostOf(state, 'palisade'), buildCostOf(after, 'palisade')],
    palisadeHp: [maxHpOf(state, 'palisade'), maxHpOf(after, 'palisade')],
    castleHp: [castleMaxHp(state), castleMaxHp(after)],
    unlocksGate: region.feature === CONFIG.buildings.gate.requiredFeature && Boolean(buildRequirement(state, 'gate')),
  };
}

function slotFrom(state, id) {
  return Number.isInteger(id) ? state.slots[id] : undefined;
}

export function applyAction(state, action) {
  if (!action || typeof action !== 'object') return fail('Ungültige Aktion');
  switch (action.type) {
    case 'place': {
      const { site, reason } = inspectSite(state, action.building, action.x, action.y);
      if (reason) return fail(reason);
      if (state.slots.filter(s => s.building).length >= CONFIG.placement.maxBuildings) return fail('Dein Reich hat die Baugrenze erreicht.');
      const spare = state.slots.find(s => s.free && !s.building);
      const id = spare?.id ?? state.slots.length;
      const slot = { ...site, id, building: null };
      state.slots[id] = slot;
      const result = applyAction(state, { type: 'build', slot: id, building: action.building });
      if (!result.ok) {
        if (spare) state.slots[id] = spare;
        else state.slots.pop();
        return result;
      }
      if (slot.kind === 'wall') state.paths = buildPaths(state.regions, state.slots);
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
      if (!slot.free && slot.kind === 'wall') {
        // Retain the original road anchor for existing placement and migration code.
        const moved = { ...site, id: state.slots.length, building };
        state.slots.push(moved);
        slot.building = null;
        state.gold -= cost;
        state.paths = buildPaths(state.regions, state.slots);
        return { ok: true, slot: moved.id };
      }
      state.gold -= cost;
      const dx = site.x - slot.x, dy = site.y - slot.y;
      Object.assign(slot, site);
      for (const troop of state.troops) if (troop.home === slot.id) {
        troop.x += dx; troop.y += dy; troop.postX += dx; troop.postY += dy;
      }
      if (slot.kind === 'wall') state.paths = buildPaths(state.regions, state.slots);
      return { ok: true, slot: slot.id };
    }
    case 'demolish': {
      if (state.phase !== 'day') return fail('Reiße Gebäude am Tag ab.');
      const slot = slotFrom(state, action.slot);
      const building = slot?.building;
      if (!building) return fail('Wähle ein Gebäude.');
      const refund = building.ruined ? 0 : Math.floor(CONFIG.buildings[building.type].cost * CONFIG.placement.refundFactor);
      slot.building = null;
      if (building.type === 'barracks') state.troops = state.troops.filter(troop => troop.home !== slot.id);
      if (slot.kind === 'wall') state.paths = buildPaths(state.regions, state.slots);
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
      const cost = Math.ceil(buildingDef(building.type, building.level, action.path).cost * CONFIG.placement.refitFactor);
      if (state.gold < cost) return fail('Nicht genug Gold.');
      state.gold -= cost;
      building.path = action.path;
      refreshMaxHp(state);
      if (building.type === 'barracks') refreshTroopHp(state, slot);
      return { ok: true };
    }
    case 'build': {
      if (state.phase !== 'day') return fail('Bauen geht nur bei Tag');
      const slot = slotFrom(state, action.slot);
      const def = Object.hasOwn(CONFIG.buildings, action.building) ? CONFIG.buildings[action.building] : undefined;
      if (!slot || !def) return fail('Ungültiger Bauplatz');
      if (!state.regions[slot.regionId].owned) return fail('Erobere zuerst diese Region');
      if (slot.building) return fail('Auf diesem Platz steht schon ein Gebäude');
      if (!buildOptions(slot).includes(action.building)) {
        return fail(slot.kind === 'wall' ? 'Auf Straßenplätze passen nur Palisaden und Wachtore.' : 'Dieses Gebäude passt nicht auf diesen Platz.');
      }
      const requirement = buildRequirement(state, action.building);
      if (requirement) return fail(requirement);
      const cost = buildCostOf(state, action.building);
      if (state.gold < cost) return fail('Nicht genug Gold');
      state.gold -= cost;
      const hp = maxHpOf(state, action.building);
      slot.building = { type: action.building, level: 1, path: null, hp, maxHp: hp, cd: 0, hit: 0, ruined: false };
      state.stats.built += 1;
      if (action.building === 'barracks') onBarracksBuilt(state, slot);
      refreshMaxHp(state);
      return { ok: true };
    }
    case 'upgrade': {
      if (state.phase !== 'day') return fail('Upgrades gehen nur bei Tag');
      const slot = slotFrom(state, action.slot);
      const b = slot?.building;
      if (!b || b.ruined) return fail('Wähle ein intaktes Gebäude');
      if (!state.regions[slot.regionId].owned) return fail('Erobere zuerst diese Region');
      if (b.level >= 3) return fail('Dieses Gebäude hat bereits Stufe 3');
      const option = upgradeOptions(state, b).find((entry) => entry.path === action.path);
      if (!option) return fail('Wähle einen verfügbaren Pfad');
      if (state.gold < option.cost) return fail('Nicht genug Gold');
      state.gold -= option.cost;
      b.level = option.level;
      b.path = option.path;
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
    case 'conquer': {
      const region = Number.isInteger(action.region) ? state.regions[action.region] : undefined;
      if (!region) return fail('Ungültige Region');
      const info = conquestInfo(state, region);
      if (info.reason) return fail(info.reason);
      state.gold -= info.cost.gold;
      spendTroops(state, info.cost.troops);
      region.owned = true;
      state.stats.conquered += 1;
      const loot = CONFIG.conquest.loot[region.ring] || 0;
      state.gold += loot;
      state.stats.goldEarned += loot;
      // The front moves: new roads, and the coming night is planned again.
      state.paths = buildPaths(state.regions, state.slots);
      state.wave = planNight(state, state.night);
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
    case 'castleBlessing': {
      if (state.phase !== 'night' || !hasDecree(state, 'blessing')) return fail('Der Burgsegen ist nicht verfügbar');
      const spell = CONFIG.council.nodes.blessing;
      if (state.castle.hp >= state.castle.maxHp) return fail('Die Burg hat volle LP');
      if (state.council.mana < spell.manaCost) return fail('Nicht genug Mana');
      state.council.mana -= spell.manaCost;
      state.castle.hp = Math.min(state.castle.maxHp, state.castle.hp + spell.heal);
      return { ok: true };
    }
    case 'fireRain': {
      if (state.phase !== 'night') return fail('Feuerregen nur in der Nacht');
      const ab = state.abilities.fireRain;
      if (ab.cd > 0) return fail(`Feuerregen lädt noch (${Math.ceil(ab.cd)} s)`);
      if (!Number.isFinite(action.x) || !Number.isFinite(action.y)) return fail('Ungültiges Ziel');
      if (state.strikes.length >= CONFIG.limits.strikes) return fail('Zu viele Zauber gleichzeitig');
      const def = CONFIG.abilities.fireRain;
      ab.cd = def.cooldown * (hasDecree(state, 'embers') ? CONFIG.council.nodes.embers.cooldownFactor : 1);
      state.strikes.push({ x: action.x, y: action.y, t: def.delay, max: def.delay });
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
