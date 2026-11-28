// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { CONFIG } from '../config.js';
import { checkPlacement, makeBuilding, buildingAt } from './buildings.js';
import { def } from './network.js';
import { startWave } from './waves.js';
import { isOver } from './state.js';

export function refundFor(type) {
  return Math.floor(def(type).cost * CONFIG.economy.refundRate);
}

export function applyAction(state, action) {
  if (isOver(state) && action.type !== 'noop') return { ok: false, reason: 'Die Partie ist vorbei' };
  switch (action.type) {
    case 'build': {
      const { building, col, row } = action;
      const check = checkPlacement(state, building, col, row);
      if (!check.ok) return check;
      const cost = def(building).cost;
      if (state.gold < cost) return { ok: false, reason: `Nicht genug Gold (${cost} benötigt)` };
      state.gold -= cost;
      const b = makeBuilding(state, building, col, row);
      state.buildings.push(b);
      state.netRev += 1;
      state.stats.built += 1;
      return { ok: true, id: b.id };
    }
    case 'demolish': {
      const b = action.id !== undefined
        ? state.buildings.find((x) => x.id === action.id)
        : buildingAt(state, action.col, action.row);
      if (!b) return { ok: false, reason: 'Hier steht nichts' };
      if (def(b.type).fixed) return { ok: false, reason: 'Das Hauptquartier kann nicht abgerissen werden' };
      const refund = refundFor(b.type);
      state.gold += refund;
      state.buildings.splice(state.buildings.indexOf(b), 1);
      state.netRev += 1;
      return { ok: true, refund };
    }
    case 'startWave': {
      if (state.phase !== 'build') return { ok: false, reason: 'Die Welle läuft bereits' };
      const bonus = startWave(state, true);
      return bonus === false ? { ok: false, reason: 'Keine weitere Welle' } : { ok: true, bonus };
    }
    case 'setTarget': {
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).tower) return { ok: false, reason: 'Nur für Türme' };
      if (!CONFIG.targetModes.includes(action.mode)) return { ok: false, reason: 'Unbekannter Zielmodus' };
      b.target = action.mode;
      return { ok: true };
    }
    case 'setPriority': {
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).tower) return { ok: false, reason: 'Nur für Türme' };
      b.prio = !!action.high;
      return { ok: true };
    }
    default:
      return { ok: false, reason: `Unbekannte Aktion: ${action.type}` };
  }
}
