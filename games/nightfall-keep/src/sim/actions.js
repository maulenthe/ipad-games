// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { CONFIG } from '../config.js';
import { startNight } from './day.js';
import { buildPaths } from './map.js';
import { planNight } from './waves.js';
import { buildCostOf, rebuildCostOf, maxHpOf, castleMaxHp, conquestCost, isFrontier, upgradeOptions } from './rules.js';
import { councilReason, hasDecree } from './council.js';
import { onBarracksBuilt, spendTroops, refreshTroopHp } from './troops.js';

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
  const info = { cost, loot: CONFIG.conquest.loot[region.ring] || 0, newFronts: 0, slots: 0, reason: null };
  for (const g of state.regions) if (g.parent === region.id && !g.owned) info.newFronts++;
  info.newFronts -= 1; // the region itself stops being a front
  for (const s of state.slots) if (s.regionId === region.id && s.kind !== 'wall') info.slots++;
  if (state.phase !== 'day') info.reason = 'Erobern geht nur bei Tag';
  else if (region.owned) info.reason = 'Diese Region gehört schon zu deinem Reich';
  else if (!isFrontier(state, region)) info.reason = 'Erobere zuerst eine angrenzende Region';
  else if (state.troops.length < cost.troops) info.reason = `Du brauchst ${cost.troops} Truppen. Baue eine Kaserne.`;
  else if (state.gold < cost.gold) info.reason = 'Nicht genug Gold';
  return info;
}

function slotFrom(state, id) {
  return Number.isInteger(id) ? state.slots[id] : undefined;
}

export function applyAction(state, action) {
  if (!action || typeof action !== 'object') return fail('Ungültige Aktion');
  switch (action.type) {
    case 'build': {
      if (state.phase !== 'day') return fail('Bauen geht nur bei Tag');
      const slot = slotFrom(state, action.slot);
      const def = Object.hasOwn(CONFIG.buildings, action.building) ? CONFIG.buildings[action.building] : undefined;
      if (!slot || !def) return fail('Ungültiger Bauplatz');
      if (!state.regions[slot.regionId].owned) return fail('Erobere zuerst diese Region');
      if (slot.building) return fail('Auf diesem Platz steht schon ein Gebäude');
      if (!buildOptions(slot).includes(action.building)) {
        return fail(slot.kind === 'wall' ? 'Auf Straßenplätze passen nur Palisaden' : 'Dieses Gebäude passt nicht auf diesen Platz');
      }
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
