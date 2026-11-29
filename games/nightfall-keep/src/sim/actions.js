// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { CONFIG } from '../config.js';
import { startNight } from './day.js';

const fail = (reason) => ({ ok: false, reason });

export function buildCost(type) {
  return CONFIG.buildings[type].cost;
}

export function rebuildCost(type) {
  return Math.ceil(CONFIG.buildings[type].cost * CONFIG.economy.rebuildFactor);
}

/** Building types a slot accepts. */
export function buildOptions(slot) {
  return Object.keys(CONFIG.buildings).filter((t) => CONFIG.buildings[t].slot === slot.kind);
}

export function applyAction(state, action) {
  if (!action || typeof action !== 'object') return fail('Ungültige Aktion');
  switch (action.type) {
    case 'build': {
      if (state.phase !== 'day') return fail('Bauen geht nur bei Tag');
      const slot = Number.isInteger(action.slot) ? state.slots[action.slot] : undefined;
      const def = Object.hasOwn(CONFIG.buildings, action.building) ? CONFIG.buildings[action.building] : undefined;
      if (!slot || !def) return fail('Ungültiger Bauplatz');
      if (slot.building) return fail('Auf diesem Platz steht schon ein Gebäude');
      if (def.slot !== slot.kind) return fail(slot.kind === 'wall' ? 'Auf Straßenplätze passen nur Palisaden' : 'Baue Palisaden auf einen Straßenplatz');
      if (state.gold < def.cost) return fail('Nicht genug Gold');
      state.gold -= def.cost;
      slot.building = { type: action.building, hp: def.hp, maxHp: def.hp, cd: 0, hit: 0, ruined: false };
      state.stats.built += 1;
      return { ok: true };
    }
    case 'rebuild': {
      if (state.phase !== 'day') return fail('Wiederaufbau geht nur bei Tag');
      const slot = Number.isInteger(action.slot) ? state.slots[action.slot] : undefined;
      const b = slot?.building;
      if (!b || !b.ruined) return fail('Hier ist keine Ruine');
      const cost = rebuildCost(b.type);
      if (state.gold < cost) return fail('Nicht genug Gold');
      state.gold -= cost;
      b.ruined = false;
      b.hp = b.maxHp;
      return { ok: true };
    }
    case 'startNight': {
      if (state.phase !== 'day') return fail('Die Nacht läuft schon');
      startNight(state);
      return { ok: true };
    }
    case 'fireRain': {
      if (state.phase !== 'night') return fail('Feuerregen nur in der Nacht');
      const ab = state.abilities.fireRain;
      if (ab.cd > 0) return fail(`Feuerregen lädt noch (${Math.ceil(ab.cd)} s)`);
      if (!Number.isFinite(action.x) || !Number.isFinite(action.y)) return fail('Ungültiges Ziel');
      if (state.strikes.length >= CONFIG.limits.strikes) return fail('Zu viele Zauber gleichzeitig');
      const def = CONFIG.abilities.fireRain;
      ab.cd = def.cooldown;
      state.strikes.push({ x: action.x, y: action.y, t: def.delay, max: def.delay });
      return { ok: true };
    }
    default:
      return fail(`Unbekannte Aktion: ${action.type}`);
  }
}
