import { CONFIG } from '../config.js';
import { TERRAIN } from './map.js';

// Independent corrosion effect for acid weapons. These functions do not mutate their inputs.
// Armour applies to every pulse, making corrosion good against unarmoured groups.
export function applyCorrosion(effect, damagePerSecond, duration) {
  const active = effect?.remaining > 0;
  return {
    remaining: Math.max(active ? effect.remaining : 0, duration),
    damagePerSecond: Math.max(active ? effect.damagePerSecond : 0, damagePerSecond),
    elapsed: active ? effect.elapsed : 0,
  };
}

// Returns pulse count and the updated effect. Only time before expiry can create pulses.
export function stepCorrosion(effect, dt, pulseSeconds) {
  if (!effect || effect.remaining <= 0 || dt <= 0 || !(pulseSeconds > 0)) return { effect, pulses: 0 };
  const elapsed = effect.elapsed + Math.min(dt, effect.remaining);
  const count = Math.floor((elapsed + 1e-9) / pulseSeconds);
  const remaining = Math.max(0, effect.remaining - dt);
  return { effect: remaining > 0 ? { ...effect, remaining, elapsed: elapsed - count * pulseSeconds } : null, pulses: count };
}

// A saltworks stands on land next to water, not on water itself.
export function isCoastal(map, col, row) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.terrainAt(col + dx, row + dy) === TERRAIN.water);
}

// Cone towers display the status they actually apply.
export function coneEffect(stats) {
  return stats.acidDps > 0
    ? { kind: 'acid', damage: stats.acidDps, duration: stats.acidTime }
    : { kind: 'burn', damage: stats.burnDps, duration: stats.burnTime };
}

/**
 * Probe „Säure frisst Panzer“ (06.12.): armour an etched enemy loses against every hit on a map with `acidEtch`
 * (0 elsewhere or when the acid has worn off). Added to the pierce of the hit in combat.js damageEnemy.
 */
export function etchPierce(state, e) {
  if (!(e.corrosion?.remaining > 0) || !CONFIG.maps[state.mapId]?.acidEtch) return 0;
  return CONFIG.combat.etchArmor;
}
