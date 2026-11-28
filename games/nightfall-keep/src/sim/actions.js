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
  switch (action.type) {
    case 'build': {
      if (state.phase !== 'day') return fail('Bauen geht nur bei Tag');
      const slot = state.slots[action.slot];
      const def = CONFIG.buildings[action.building];
      if (!slot || !def) return fail('Ungültiger Bauplatz');
      if (slot.building) return fail('Hier steht schon etwas');
      if (def.slot !== slot.kind) return fail(slot.kind === 'wall' ? 'Auf der Straße nur Palisaden' : 'Palisaden gehören auf die Straße');
      if (state.gold < def.cost) return fail('Nicht genug Gold');
      state.gold -= def.cost;
      slot.building = { type: action.building, hp: def.hp, maxHp: def.hp, cd: 0, hit: 0, ruined: false };
      state.stats.built += 1;
      return { ok: true };
    }
    case 'rebuild': {
      if (state.phase !== 'day') return fail('Wiederaufbau geht nur bei Tag');
      const slot = state.slots[action.slot];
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
      if (state.phase !== 'day') return fail('Es ist schon Nacht');
      startNight(state);
      return { ok: true };
    }
    case 'fireRain': {
      if (state.phase !== 'night') return fail('Feuerregen nur in der Nacht');
      const ab = state.abilities.fireRain;
      if (ab.cd > 0) return fail(`Feuerregen lädt noch (${Math.ceil(ab.cd)} s)`);
      const def = CONFIG.abilities.fireRain;
      ab.cd = def.cooldown;
      state.strikes.push({ x: action.x, y: action.y, t: def.delay, max: def.delay });
      return { ok: true };
    }
    default:
      return fail(`Unbekannte Aktion: ${action.type}`);
  }
}
