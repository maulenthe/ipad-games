// Rules for optional headquarters upgrades in endless mode. No clock or DOM access.
import { CONFIG } from '../config.js';
import { waveCount } from './waves.js';

/** QA 06.12.: endless follows a campaign victory only; a daily order ends with its result (endless points would count nowhere). */
export function endlessOffered(state) {
  return state.phase === 'won' && !state.endless && !state.daily;
}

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

/** Strength of a wave spec: [enemy HP × count summed, times the wave HP factor; number of enemies]. */
export function waveStrength(spec) {
  let hp = 0;
  let n = 0;
  for (const [type, count] of spec.groups) {
    hp += count * CONFIG.enemies[type].hp;
    n += count;
  }
  return [hp * spec.hp, n];
}

/**
 * Endless floor (SLC-003 rule, QA 03.12.): endless wave k (1 = the first after the victory wave) is never weaker than
 * the victory wave `boss` – at least as many enemies and at least its strength × (1 + growth)^(k − 1). The floor adds
 * enemies (bosses keep their count, the HP factor stays, so it still grows wave by wave). The skeleton cycle alone
 * starts weaker (e.g. Eisenkessel: boss wave 9789 HP, endless wave 1 5832).
 */
export function endlessFloor(spec, k, boss) {
  const [S, C] = waveStrength(spec);
  const [bS, bC] = waveStrength(boss);
  const fixedS = bossHp(spec);
  const fixedC = spec.groups.reduce((n, [type, count]) => n + (CONFIG.enemies[type].boss ? count : 0), 0);
  if (C - fixedC <= 0 || S - fixedS <= 0) return spec;
  const want = bS * (1 + CONFIG.waves.endlessFloor.growth) ** (k - 1);
  const cm = Math.max(1, (bC - fixedC) / (C - fixedC), (want - fixedS) / (S - fixedS));
  if (cm === 1) return spec;
  return {
    hp: spec.hp,
    groups: spec.groups.map(([type, count, interval, delay]) => (CONFIG.enemies[type].boss ? [type, count, interval, delay]
      : [type, Math.ceil(count * cm), interval / cm, delay])),
  };
}

function bossHp(spec) {
  let hp = 0;
  for (const [type, count] of spec.groups) if (CONFIG.enemies[type].boss) hp += count * CONFIG.enemies[type].hp;
  return hp * spec.hp;
}
