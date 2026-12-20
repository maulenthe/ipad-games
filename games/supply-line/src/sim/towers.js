// Tower upgrade paths (VISION §6): two paths per tower with three tiers each (+ the Meisterstück in endless, SLC-017).
// Bloons rule: only one path may go beyond tier 2. Tier 3 needs the research "Meisterstufe"
// (Balance 2026-12-01: only where the match offers it – the campaign stops at tier 2).
// towerStats() returns the effective stats of a tower; everything that shoots asks here.
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';
import { hasTech, techAllowed } from './tech.js';
import { learnBlock } from './learn.js';
import { waveCount } from './waves.js';
import { def, getNetwork, centerOf, depotStats } from './network.js';
import { recordSpend } from './stats.js';
import { talentAdd } from './talents.js';

const U = CONFIG.upgrades;
const cache = new Map(); // "type:p0:p1" -> frozen stats object (no allocation per shot)

/** Upgrade levels [path0, path1] of a tower (old saves: [0, 0]). */
export function tiersOf(b) {
  return b.ups ?? [0, 0];
}

function applyTier(stats, tier) {
  for (const [k, v] of Object.entries(tier.set ?? {})) stats[k] = v;
  for (const [k, v] of Object.entries(tier.add ?? {})) stats[k] = (stats[k] ?? 0) + v;
  for (const [k, v] of Object.entries(tier.mul ?? {})) stats[k] = (stats[k] ?? 0) * v;
}

/** Effective tower stats incl. upgrades (base values from config, then tiers in order). */
const byBuilding = new WeakMap(); // building -> { p0, p1, stats } (avoids a string key per call)

export function towerStats(b) {
  const [p0, p1] = tiersOf(b);
  const hit = byBuilding.get(b);
  if (hit && hit.p0 === p0 && hit.p1 === p1) return hit.stats;
  const s = statsFor(b.type, p0, p1);
  byBuilding.set(b, { p0, p1, stats: s });
  return s;
}

/** Stats of a tower type at the given path tiers (cached, frozen). */
export function statsFor(type, p0, p1) {
  const d = def(type);
  const key = `${type}:${p0}:${p1}`;
  let s = cache.get(key);
  if (!s) {
    s = {
      pierce: 0, multi: 1, slow: 0, slowTime: 0, mine: 0, minRange: 0, splash: 0, ground: false, air: false, burst: 0,
      cone: 0, burnDps: 0, burnTime: 0, acidDps: 0, acidTime: 0, puddle: 0, chain: 0, shieldMul: 1, stun: 0, pulse: 0, ...d.tower,
    };
    const paths = d.paths ?? [];
    // Within a path tiers apply in order; "set" values of a later tier win.
    for (let p = 0; p < paths.length; p++) {
      const level = p === 0 ? p0 : p1;
      for (let i = 0; i < level; i++) applyTier(s, paths[p].tiers[i]);
    }
    s.range = Math.round(s.range * 100) / 100;
    s.interval = Math.round(s.interval * 1000) / 1000;
    s = Object.freeze(s);
    cache.set(key, s);
  }
  return s;
}

/** Effective range of tower b in tiles: tiers, signal tower and talent „Scharfe Augen“. */
export function towerRange(state, b, t = towerStats(b)) {
  return t.range * signalFactor(state, b) + talentAdd(state, 'range');
}

const signalCache = new WeakMap(); // state -> { rev, boosted: Set of tower ids }

/** Range factor from signal towers in reach (1 or 1 + bonus; several signals do not stack). */
export function signalFactor(state, b) {
  let c = signalCache.get(state);
  if (!c || c.rev !== state.netRev || c.n !== state.buildings.length) {
    const boosted = new Set();
    const net = getNetwork(state);
    for (const s of state.buildings) {
      const sup = def(s.type).support;
      if (!sup?.rangeBonus || !net.online(s)) continue; // the Wartungshalle has a radius but no range bonus
      const sc = centerOf(s);
      for (const t of state.buildings) {
        if (!def(t.type).tower) continue;
        const tc = centerOf(t);
        if (Math.hypot(tc.x - sc.x, tc.y - sc.y) <= sup.radius + 1e-9) boosted.add(t.id);
      }
    }
    c = { rev: state.netRev, n: state.buildings.length, boosted, bonus: def('signal').support.rangeBonus };
    signalCache.set(state, c);
  }
  return c.boosted.has(b.id) ? 1 + c.bonus : 1;
}

const armsCache = new WeakMap(); // state -> { rev, n, mul }

/**
 * Probe „HQ mit Weiche“: damage factor of tower b from a Zeughaus (1 + arms of the HQ's tier for every online tower
 * whose type the way does not skip; else 1). Counts after armour, like the veteran rank.
 */
export function armsMul(state, b) {
  let c = armsCache.get(state);
  if (!c || c.rev !== state.netRev || c.n !== state.buildings.length) {
    const hq = state.buildings.find((h) => h.type === 'hq' && !h.outpost && h.branch != null);
    c = { rev: state.netRev, n: state.buildings.length, mul: 1 + (hq ? depotStats(hq)?.arms ?? 0 : 0), skip: hq ? def('hq').branches[hq.branch].skip ?? [] : [] };
    armsCache.set(state, c);
  }
  return c.mul > 1 && !c.skip.includes(b.type) && getNetwork(state).online(b) ? c.mul : 1;
}

/** Damage per minute of a tower at these stats, summed over all enemies one shot hits (burn counted per target). */
export function damagePerMinute(s) {
  const targets = Math.max(1, s.multi) * (1 + (s.chain ?? 0));
  return (s.damage * targets * 60) / s.interval + ((s.burnDps ?? 0) + (s.acidDps ?? 0)) * 60;
}

/**
 * SL-026 "Wirkung" of a tower: damage per minute × covered path (range minus dead zone) × area and
 * control factors (slow, stun, mines, puddles, pulse, armour piercing). One number to compare a
 * tier with a new tower of the same type. Factors are in CONFIG.upgrades.power.
 */
export function towerPower(s) {
  const W = U.power;
  let area = 1 + ((s.splash ?? 0) + (s.burst ?? 0)) * W.splash + (s.cone ?? 0) * W.cone + (s.pulse ? W.pulse : 0) // burst: flak (chain F)
    + (s.line ?? 0) * W.line; // line: the row a cannon ball flies through (chain G)
  if (s.mine) area += W.mine;
  if (s.puddle) area += W.puddle;
  let control = 1 + (s.pierce ?? 0) * W.pierce + Math.max(0, (s.shieldMul ?? 1) - 1) * W.shield;
  if (s.slow) control += (1 - s.slow) * Math.min(1, (s.slowTime ?? 0) / W.slowSeconds);
  if (s.stun) control += (s.stun / s.interval) * W.stun;
  const burn = (s.burnDps ?? 0) * 60 * Math.min(1, (s.burnTime ?? 0) / W.burnSeconds);
  const acid = (s.acidDps ?? 0) * 60 * Math.min(1, (s.acidTime ?? 0) / W.burnSeconds);
  const dpm = damagePerMinute({ ...s, burnDps: 0, acidDps: 0 }) + burn + acid;
  return dpm * Math.max(0.5, s.range - (s.minRange ?? 0)) * area * control;
}

/**
 * SL-026: value of the next tier on a path. gain = Wirkung after / before − 1; perGold = Wirkung added
 * per gold, relative to a new tower of the same type (1 = as good as building another one).
 */
export function upgradeValue(type, ups, path) {
  const tiers = def(type).paths?.[path]?.tiers;
  if (!tiers || ups[path] >= tiers.length) return null;
  const now = towerPower(statsFor(type, ups[0], ups[1]));
  const next = towerPower(path === 0 ? statsFor(type, ups[0] + 1, ups[1]) : statsFor(type, ups[0], ups[1] + 1));
  const base = towerPower(statsFor(type, 0, 0)) / def(type).cost;
  const cost = tiers[ups[path]].cost;
  return { gain: next / now - 1, perGold: (next - now) / cost / base };
}

// Stat rows for the before/after preview of a tower upgrade (label, value -> number shown).
const DELTA_ROWS = [
  ['damage', t('Schaden'), (s) => s.damage],
  ['rate', t('Schuss/min'), (s) => Math.round(60 / s.interval)],
  ['range', t('Reichweite'), (s) => s.range],
  ['splash', t('Fläche'), (s) => s.splash],
  ['burst', t('Sprengradius'), (s) => s.burst],
  ['line', t('Reihenbreite'), (s) => (s.line ? s.line * 2 : 0)], // chain G: width of the row the ball hits, in tiles
  ['pierce', t('Durchschlag'), (s) => s.pierce],
  ['multi', t('Ziele'), (s) => s.multi],
  ['chain', t('Sprünge'), (s) => s.chain],
  ['burn', t('Brand/s'), (s) => s.burnDps],
  ['burnTime', t('Brenndauer'), (s) => s.burnTime],
  ['acid', t('Ätzung/s'), (s) => s.acidDps],
  ['acidTime', t('Ätzdauer'), (s) => s.acidTime],
  ['slow', t('Bremse %'), (s) => (s.slow ? Math.round((1 - s.slow) * 100) : 0)],
  ['stun', t('Betäubung'), (s) => s.stun],
  // QA: same name as the panel line, a cost (lower is better). Lesbarkeit 2026-12-01: ammo per minute
  // (shots/min × ammo per shot × targets), so a faster tower also shows that it needs more supply.
  ['ammo', t('Verbrauch'), (s) => ammoPerMinute(s)],
];

/** Ammo a tower uses per minute of constant fire (multi-shots at most once per target). Rounded for display. */
export function ammoPerMinute(s) {
  const v = (60 / s.interval) * s.ammoPerShot * (s.multi ?? 1);
  return v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
}

/**
 * Before/after of the next tier on one path (VISION §6, Design-Grundsatz 8).
 * Returns { dpm: [before, after], power: [before, after] (Wirkung), perGold (vs. a new tower),
 * rows: [{ key, label, from, to }] } – only rows that change – or null at the top.
 */
export function upgradeDelta(type, ups, path) {
  const tiers = def(type).paths?.[path]?.tiers;
  if (!tiers || ups[path] >= tiers.length) return null;
  const now = statsFor(type, ups[0], ups[1]);
  const next = path === 0 ? statsFor(type, ups[0] + 1, ups[1]) : statsFor(type, ups[0], ups[1] + 1);
  const rows = [];
  for (const [key, label, get] of DELTA_ROWS) {
    const from = get(now);
    const to = get(next);
    if (Math.abs(to - from) > 1e-6) rows.push({ key, label, from, to });
  }
  const v = upgradeValue(type, ups, path);
  return { dpm: [damagePerMinute(now), damagePerMinute(next)], power: [towerPower(now), towerPower(next)], perGold: v.perGold, rows, ammo: def(type).tower?.ammo };
}

/** Next tier of a path: { tier (1-based), name, cost, desc } or null at the top. */
export function nextTier(b, path) {
  const paths = def(b.type).paths;
  if (!paths?.[path]) return null;
  const level = tiersOf(b)[path];
  const t = paths[path].tiers[level];
  return t ? { tier: level + 1, name: t.name, cost: t.cost, desc: t.desc, effect: t.effect ?? '', master: !!t.master } : null;
}

/**
 * Highest tower tier in this match: tier 3 only where the match offers „Meisterstufe“ (Balance 2026-12-01).
 * SLC-017: in endless every match has tier 3 and the Meisterstück (tier 4).
 */
export function topTier(state) {
  if (state.endless) return U.maxTier + 1;
  return techAllowed(state, U.tier3Tech) ? U.maxTier : U.otherMax;
}

/** Endless waves held so far (0 before the first endless wave). */
export function endlessWave(state) {
  return state.endless ? Math.max(0, state.wave - waveCount(state)) : 0;
}

/** Does tier 3 need the research „Meisterstufe“ here? Not in endless on a map that never offers it. */
export function tier3NeedsTech(state) {
  return !hasTech(state, U.tier3Tech) && (!state.endless || techAllowed(state, U.tier3Tech));
}

/** { ok } or { ok: false, reason, rule } – rule: 'max' | 'other' | 'tech' | 'gold'. */
export function checkTowerUpgrade(state, b, path) {
  const d = def(b.type);
  if (!d.tower || !d.paths?.[path]) return { ok: false, reason: t('Diesen Ausbau gibt es nicht'), rule: 'max' };
  const next = nextTier(b, path);
  if (!next) return { ok: false, reason: t('Höchste Stufe erreicht'), rule: 'max' };
  if (next.tier > topTier(state)) return { ok: false, reason: t('Höchste Stufe erreicht'), rule: 'max' };
  const stage = learnBlock(state, 'upgrade');
  if (stage) return { ok: false, reason: stage.locked, rule: 'learn' };
  const other = tiersOf(b)[1 - path];
  if (next.tier > U.otherMax && other > U.otherMax) {
    return { ok: false, reason: t('Nur eine Ausbaulinie darf auf Stufe 3. „{name}“ ist schon dort.', { name: d.paths[1 - path].name }), rule: 'other' };
  }
  if (next.tier === U.maxTier && tier3NeedsTech(state)) {
    return { ok: false, reason: t('Erforsche zuerst „{name}“', { name: CONFIG.tech.nodes[U.tier3Tech].name }), rule: 'tech' };
  }
  if (next.master && endlessWave(state) < U.master.afterWave) {
    return { ok: false, reason: t('Meisterstück ab Endlos-Welle {n}', { n: U.master.afterWave }), rule: 'wave' };
  }
  if (state.gold < next.cost) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: next.cost }), rule: 'gold' };
  return { ok: true };
}

/**
 * QA-Spaß 13.12. (Salzküste: „Präzision ×24 – 24 einzelne Ausbauten, eine Klickorgie“): the towers of b's type whose next
 * tier on `path` is the same as b's and that may take it now (gold aside), b first. { ids, cost } – cost: all of them.
 */
export function sameStage(state, b, path) {
  const next = nextTier(b, path);
  if (!next) return { ids: [], cost: 0, per: 0, k: 0 };
  const ids = [];
  // QA-Spaß 14.12. („für alle“ only helps with much gold): the tapped tower first, then the towers with the most kills –
  // they stand where the fight is. With too little gold for all, the first k take the upgrade.
  const others = state.buildings.filter((y) => y !== b && y.type === b.type).sort((p, q) => (q.kills ?? 0) - (p.kills ?? 0));
  for (const x of [b, ...others]) {
    const c = checkTowerUpgrade(state, x, path);
    if (nextTier(x, path)?.tier !== next.tier || !(c.ok || c.rule === 'gold')) continue;
    ids.push(x.id);
  }
  const k = Math.min(ids.length, Math.floor(state.gold / next.cost));
  return { ids, cost: ids.length * next.cost, per: next.cost, k };
}

export function upgradeTower(state, b, path) {
  const check = checkTowerUpgrade(state, b, path);
  if (!check.ok) return check;
  const next = nextTier(b, path);
  state.gold -= next.cost;
  recordSpend(state, b.type, next.cost);
  b.invested = (b.invested ?? 0) + next.cost;
  b.ups = [...tiersOf(b)];
  b.ups[path] = next.tier;
  return { ok: true, tier: next.tier, name: next.name };
}
