// Tower upgrade paths (VISION §6): two paths per tower with three tiers each.
// Bloons rule: only one path may go beyond tier 2. Tier 3 needs the research "Meisterstufe".
// towerStats() returns the effective stats of a tower; everything that shoots asks here.
import { CONFIG } from '../config.js';
import { hasTech } from './tech.js';
import { learnBlock } from './learn.js';
import { def, getNetwork, centerOf } from './network.js';
import { recordSpend } from './stats.js';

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
      pierce: 0, multi: 1, slow: 0, slowTime: 0, mine: 0, minRange: 0, splash: 0, ground: false,
      cone: 0, burnDps: 0, burnTime: 0, puddle: 0, chain: 0, shieldMul: 1, stun: 0, pulse: 0, ...d.tower,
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

/** Next tier of a path: { tier (1-based), name, cost, desc } or null at the top. */
export function nextTier(b, path) {
  const paths = def(b.type).paths;
  if (!paths?.[path]) return null;
  const level = tiersOf(b)[path];
  const t = paths[path].tiers[level];
  return t ? { tier: level + 1, name: t.name, cost: t.cost, desc: t.desc } : null;
}

/** { ok } or { ok: false, reason, rule } – rule: 'max' | 'other' | 'tech' | 'gold'. */
export function checkTowerUpgrade(state, b, path) {
  const d = def(b.type);
  if (!d.tower || !d.paths?.[path]) return { ok: false, reason: 'Diesen Ausbau gibt es nicht', rule: 'max' };
  const next = nextTier(b, path);
  if (!next) return { ok: false, reason: 'Höchste Stufe erreicht', rule: 'max' };
  const stage = learnBlock(state, 'upgrade');
  if (stage) return { ok: false, reason: stage.locked, rule: 'learn' };
  const other = tiersOf(b)[1 - path];
  if (next.tier > U.otherMax && other > U.otherMax) {
    return { ok: false, reason: `Nur eine Ausbaulinie darf auf Stufe 3. „${d.paths[1 - path].name}“ ist schon dort.`, rule: 'other' };
  }
  if (next.tier > U.otherMax && !hasTech(state, U.tier3Tech)) {
    return { ok: false, reason: `Erforsche zuerst „${CONFIG.tech.nodes[U.tier3Tech].name}“`, rule: 'tech' };
  }
  if (state.gold < next.cost) return { ok: false, reason: `Nicht genug Gold (${next.cost} benötigt)`, rule: 'gold' };
  return { ok: true };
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
