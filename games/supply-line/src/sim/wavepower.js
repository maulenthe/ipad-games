// QA-Spaß 12.12. („ich tippe einfach immer auf Grün“): the Wirkung of a tower against the enemies of one wave.
// towerPower() counts every point of a hit. Against a real wave a hit loses what the armour eats and what is left
// over when the enemy dies (6 HP swarm, 9 damage bolt: 3 points are lost). So a faster crossbow (Kadenz) is as good
// as a harder one (Präzision) against the early swarms, and the harder one wins against the late, tough waves –
// „jetzt oder später“ is then a real choice on every map. Display only: bots and balance use towerPower().
import { towerPower, statsFor } from './towers.js';
import { waveSpec, waveGroups, waveCount, mapHpFactor, planned, planHp } from './waves.js';
import { hitDamage } from './combat.js';
import { levelHp } from './difficulty.js';
import { CONFIG } from '../config.js';

/**
 * Mean damage one hit of stats `st` really takes from an enemy of wave num (armour and overkill counted), or null
 * when the tower cannot hit any enemy of that wave (flak against a ground wave, a mortar against flyers).
 */
export function waveHit(st, num, ctx) {
  const spec = waveSpec(num, ctx);
  if (!spec || !(st.damage > 0)) return null;
  const mul = spec.hp * mapHpFactor(ctx.mapId, planned(num, ctx).at) * planHp(ctx, num) * levelHp(ctx);
  let hp = 0;
  let hits = 0;
  for (const g of waveGroups(num, ctx)) {
    const e = CONFIG.enemies[g.type];
    if (e.air ? st.ground : st.air) continue;
    const h = Math.round((e.hp + (e.shield ?? 0)) * mul);
    hp += g.count * h;
    hits += g.count * Math.ceil(h / hitDamage(g.type, st.damage, st.pierce));
  }
  return hits ? hp / hits : null;
}

/** Wirkung (towerPower) of stats `st` against wave num: the hit counts only with what it takes. null = no target. */
export function wavePower(st, num, ctx) {
  const hit = waveHit(st, num, ctx);
  return hit === null ? null : towerPower({ ...st, damage: hit });
}

/** The two waves the upgrade table compares: { now, end } (wave numbers); end is null in endless or at the end. */
export function compareWaves(state) {
  const now = state.wave + (state.phase === 'wave' ? 0 : 1);
  const last = waveCount(state);
  if (state.endless || now > last) return { now: null, end: null };
  return { now, end: last > now ? last : null };
}

/**
 * Wirkung before → after the next tier of a path against the two waves of the table: { now: [a, b] | null,
 * end: [a, b] | null }. null where the tower hits nothing in that wave (the card then keeps towerPower()).
 */
export function upgradeWavePower(type, ups, path, state) {
  const { now, end } = compareWaves(state);
  const a = statsFor(type, ups[0], ups[1]);
  const b = statsFor(type, ups[0] + (path === 0 ? 1 : 0), ups[1] + (path === 1 ? 1 : 0));
  const at = (n) => {
    if (!n) return null;
    const x = wavePower(a, n, state);
    const y = wavePower(b, n, state);
    return x > 0 && y !== null ? [x, y] : null;
  };
  return { now: at(now), end: at(end) };
}
