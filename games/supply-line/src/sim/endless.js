// Rules for optional headquarters upgrades in endless mode. No clock or DOM access.
import { CONFIG } from '../config.js';
import { waveCount } from './waves.js';

export function endlessHqStage(b) {
  if (b?.type !== 'hq' || b.outpost) return null;
  return CONFIG.endlessHQ.stages.find(stage => stage.level === (b.level ?? 1) + 1) ?? null;
}

export function endlessHqUnlock(state, stage) {
  return !!state.endless && state.wave - waveCount(state) >= stage.afterWave;
}

/** At wave start, transfer a small reserve from the HQ to empty, connected towers. */
export function distributeEmergencyReserve(state, online, definition) {
  if (!state.endless) return 0;
  const hq = state.buildings.find(b => b.type === 'hq' && !b.outpost);
  if (!hq || hq.level < CONFIG.endlessHQ.stages[0].level) return 0;
  let moved = 0;
  for (const tower of state.buildings) {
    const d = definition(tower.type);
    const ammo = d?.tower?.ammo;
    if (!ammo || !online(tower, hq) || (tower.input[ammo] ?? 0) > 0) continue;
    const room = Math.max(0, (d.inCap?.[ammo] ?? 0) - (tower.incoming[ammo] ?? 0));
    const units = Math.min(CONFIG.endlessHQ.reserveUnits, room, hq.store[ammo] ?? 0);
    if (units <= 0) continue;
    hq.store[ammo] -= units;
    tower.input[ammo] = (tower.input[ammo] ?? 0) + units;
    moved += units;
  }
  return moved;
}
