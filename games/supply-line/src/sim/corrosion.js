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
 * „Säure frisst Panzer“ (Probe 06.12., CEO-Ja 07.12., on every acid map since 08.12.): armour an etched enemy loses
 * against every hit (0 when the acid has worn off). Added to the pierce of the hit in combat.js damageEnemy.
 */
export function etchPierce(e) {
  return e.corrosion?.remaining > 0 ? CONFIG.combat.etchArmor : 0;
}

/**
 * QA 06.12. (Probe „Säure frisst Panzer“): the end screen names what the acid opened. `extra` = damage of this hit
 * above the same hit without etching. The first hit with extra damage counts the enemy as etched (e.etched);
 * the extra damage counts for the other towers only (the sprayer's own pulses are its kills already).
 */
export function recordEtch(state, e, extra, src) {
  if (!(extra > 1e-9)) return;
  const s = (state.stats.etch ??= { foes: 0, dmg: 0, kills: 0 }); // old saves: ensureStats fills it on load
  if (!e.etched) { e.etched = true; s.foes += 1; }
  if (src && !CONFIG.buildings[src.type]?.tower?.acidDps) s.dmg += extra;
}

/**
 * „Säure zersetzt“ (Probe 12.12. Salzküste, CEO-Ja 13.12.: Salzküste and Hafenfestung, map flag `acidVuln`; Mauritz 07.12. zu Kette E: „Turm nicht stark für Aufwand“):
 * an etched enemy takes `combat.acidVuln` more damage from every hit, armoured or not. The sprayer makes every tower
 * behind it stronger. Measured (tests/acid-vuln-try.mjs): a chain-of-acid spread on death was tried too – 150 jumps a
 * match, no change in lives; the vulnerability turns a lost acid line (late HP 0.85: L23) into 20 ♥.
 */
export function etchMul(state, e) {
  return e.corrosion?.remaining > 0 && CONFIG.maps[state.mapId]?.acidVuln ? 1 + CONFIG.combat.acidVuln : 1;
}

