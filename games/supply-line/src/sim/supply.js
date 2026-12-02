// QA 2026-12-01: ammo balance for the build hint (Design-Grundsatz 8). Before the player builds a tower or a
// production building, the hint shows how many units of the ammo the network makes per minute and how
// many the towers need in a fight – now and with the new building. Pure, no DOM.
import { CONFIG } from '../config.js';
import { def, getNetwork } from './network.js';
import { recipeTime, ammoUse, hasTech } from './tech.js';
import { towerStats, statsFor, tiersOf } from './towers.js';
import { rateFactor, ammoFactor } from './service.js';
import { isUnlocked } from './buildings.js';

const TECH = CONFIG.tech;

/** Ammo good a building type feeds: the tower ammo itself, or the ammo its output (in ≤ 2 steps) becomes. */
export function ammoGoodOf(type) {
  const d = def(type);
  if (d.tower) return d.tower.ammo ?? null;
  let goods = Object.keys(d.recipe?.out ?? {});
  for (let step = 0; step < 3 && goods.length; step++) {
    const ammo = goods.find((g) => isAmmo(g));
    if (ammo) return ammo;
    const next = [];
    for (const t of Object.keys(CONFIG.buildings)) {
      const r = CONFIG.buildings[t].recipe;
      if (r && goods.some((g) => r.in[g])) next.push(...Object.keys(r.out));
    }
    goods = next;
  }
  return null;
}

function isAmmo(g) {
  for (const t of Object.keys(CONFIG.buildings)) if (CONFIG.buildings[t].tower?.ammo === g) return true;
  return false;
}

/** Per-minute recipe rates of all online producers (plus planned ones: one type or a list of types). */
function producers(state, extra) {
  const net = getNetwork(state);
  const list = [];
  for (const b of state.buildings) {
    if (def(b.type).recipe && net.online(b)) list.push({ r: def(b.type).recipe, perMin: 60 / recipeTime(state, b) });
  }
  for (const extraType of Array.isArray(extra) ? extra : [extra]) {
    if (!extraType || !def(extraType).recipe) continue;
    const t = def(extraType).recipe.time;
    list.push({ r: def(extraType).recipe, perMin: 60 / (hasTech(state, 'doubleShift') ? t / TECH.effects.doubleShiftSpeed : t) });
  }
  return list;
}

/** Units of good g the network can make per minute, limited by the chain behind it. */
function capacity(list, g, memo = new Map(), depth = 0) {
  if (memo.has(g)) return memo.get(g);
  if (depth > 6) return 0;
  memo.set(g, 0); // guards against cycles
  const makers = list.filter((p) => p.r.out[g]);
  let out = 0;
  const need = {};
  for (const p of makers) {
    out += p.r.out[g] * p.perMin;
    for (const i in p.r.in) need[i] = (need[i] ?? 0) + p.r.in[i] * p.perMin;
  }
  let scale = 1;
  for (const i in need) scale = Math.min(scale, capacity(list, i, memo, depth + 1) / need[i]);
  const v = out * Math.max(0, scale);
  memo.set(g, v);
  return v;
}

/** Ammo a tower uses per minute in a fight (constant fire × share of the time it fires). */
function towerNeed(state, stats, rate = 1, ammoMul = 1) {
  const perMin = (60 / stats.interval) * rate * stats.ammoPerShot * (stats.multi ?? 1);
  return ammoUse(state, perMin) * ammoMul * CONFIG.supply.fightShare;
}

/**
 * Ammo balance of good g: { good, made, need, withNew, newMade } per minute. made: what the chain
 * makes, need: what the online towers use in a fight, withNew: need (tower) or made (producer) with
 * the planned building of type `type`. Returns null for buildings that feed no ammo.
 */
export function ammoBalance(state, type) {
  const good = ammoGoodOf(type);
  if (!good) return null;
  const net = getNetwork(state);
  const list = producers(state, null);
  const made = capacity(list, good);
  let need = 0;
  for (const b of state.buildings) {
    if (def(b.type).tower?.ammo === good && net.online(b)) need += towerNeed(state, towerStats(b), rateFactor(state, b), ammoFactor(state, b));
  }
  const d = def(type);
  const res = { good, made: Math.round(made), need: Math.round(need), tower: !!d.tower };
  if (d.tower) res.withNew = Math.round(need + towerNeed(state, statsFor(type, 0, 0)));
  else {
    res.newMade = Math.round(capacity(producers(state, type), good));
    if (res.newMade <= res.made) res.missing = missingFor(d);
  }
  const made2 = d.tower ? res.made : res.newMade;
  const need2 = d.tower ? res.withNew : res.need;
  if (need2 > made2) res.fix = fixFor(state, good, d.tower ? [] : [type], made2, need2 - made2);
  return res;
}

/**
 * QA 2026-12-02: the ammo balance of a tower upgrade – the same numbers as the build hint. { good, made, need,
 * withUp, fix } per minute: made by the chain, need of the online towers in a fight now and with the next tier of
 * `path` on tower b (fix: what closes a gap, fixFor). null for towers without ammo or without a next tier.
 */
export function upgradeBalance(state, b, path) {
  const d = def(b.type);
  const good = d.tower?.ammo;
  const tiers = d.paths?.[path]?.tiers;
  if (!good || !tiers) return null;
  const ups = tiersOf(b);
  if (ups[path] >= tiers.length) return null;
  const next = path === 0 ? [ups[0] + 1, ups[1]] : [ups[0], ups[1] + 1];
  const net = getNetwork(state);
  let need = 0;
  for (const x of state.buildings) {
    if (def(x.type).tower?.ammo === good && net.online(x)) need += towerNeed(state, towerStats(x), rateFactor(state, x), ammoFactor(state, x));
  }
  const now = net.online(b) ? towerNeed(state, towerStats(b), rateFactor(state, b), ammoFactor(state, b)) : 0;
  const up = towerNeed(state, statsFor(b.type, next[0], next[1]), rateFactor(state, b), ammoFactor(state, b));
  const made = Math.round(capacity(producers(state, null), good));
  const res = { good, made, need: Math.round(need), withUp: Math.round(need - now + up) };
  if (res.withUp > made) res.fix = fixFor(state, good, [], made, res.withUp - made);
  return res;
}

/**
 * QA 2026-12-01: what closes an ammo gap. Tries one more of each production building of the chain
 * (alone and together, only unlocked types) on top of the planned ones (`base`). Returns
 * { types: [type…], gain } per minute: the cheapest set that closes the gap, else the set with the
 * most ammo per gold. null if nothing helps (e.g. a missing raw field).
 */
export function fixFor(state, good, base, made, gap) {
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  if (!tower) return null;
  const chain = chainStages(tower).flatMap((st) => st.b ?? []).filter((t) => t !== tower && isUnlocked(state, t));
  const cost = (set) => set.reduce((n, t) => n + CONFIG.buildings[t].cost, 0);
  let closes = null;
  let best = null;
  for (let mask = 1; mask < 1 << chain.length; mask++) {
    const set = chain.filter((_, i) => mask & (1 << i));
    const gain = Math.round(capacity(producers(state, [...base, ...set]), good) - made);
    if (gain <= 0) continue;
    const c = { types: set, gain, cost: cost(set) };
    if (gain >= gap) { if (!closes || c.cost < closes.cost || (c.cost === closes.cost && gain > closes.gain)) closes = c; }
    else if (!best || gain / c.cost > best.gain / best.cost) best = c;
  }
  const pick = closes ?? best;
  return pick ? { types: pick.types, gain: pick.gain } : null;
}

/**
 * QA 2026-12-02: level of a build balance (ammoBalance with `next` from the forecast of the next wave):
 * 'short' (red, need over made and the forecast shows empty towers or there is none), 'tight' (amber, need over
 * made but the forecast shows no empty tower), 'idle' (no need yet), 'ok'.
 */
export function balanceLevel(b) {
  const made = b.tower ? b.made : b.newMade;
  const need = b.tower ? b.withNew : b.need;
  if (need > made) return b.next === 'ok' ? 'tight' : 'short';
  return need === 0 ? 'idle' : 'ok';
}

/**
 * „Zu wenig Bolzen: baue ein Sägewerk“ for a gap between made and need per minute (fixFor), or null.
 * One text for the wave preview, the wave report and the defeat (QA 2026-12-02). { act (≤ 32), hint, text, types }.
 */
export function fixAdvice(state, good, made, need) {
  const fix = fixFor(state, good, [], made, need - made);
  if (!fix?.types.length) return null;
  const names = fix.types.map((t) => def(t).short ?? def(t).name);
  const one = fix.types.length === 1 ? `${CONFIG.missingLink.neuter.includes(fix.types[0]) ? 'ein' : 'eine'} ${names[0]}` : names.join(' + ');
  const name = CONFIG.goods[good].name;
  const hint = `Zu wenig ${name}: baue ${one}`;
  const act = hint.length <= 32 ? hint : `Mehr ${name}: baue ${one}`.length <= 32 ? `Mehr ${name}: baue ${one}` : `Baue ${one}`;
  return { act, hint, text: `${hint}.`, types: fix.types };
}

/** What a production building lacks when it adds nothing: its input good, or the building that uses its output. */
function missingFor(d) {
  const ins = Object.keys(d.recipe.in);
  if (ins.length) return ins.map((g) => CONFIG.goods[g].name).join(' + ');
  const out = Object.keys(d.recipe.out);
  const user = Object.values(CONFIG.buildings).find((x) => x.recipe && out.some((g) => x.recipe.in[g]));
  return user ? (user.short ?? user.name) : null;
}

/**
 * QA 2026-12-01 (Anleitung): the supply chain of a tower as stages, from raw producers to the tower,
 * e.g. crossbow → [{b:['sawmill']}, {g:['wood']}, {b:['boltshop']}, {g:['bolts']}, {b:['crossbow']}].
 * Inputs of one recipe stand side by side (ore + coal). Derived from the recipes, so it never goes stale.
 */
export function chainStages(towerType) {
  const ammo = def(towerType).tower?.ammo;
  if (!ammo) return [];
  const maker = (g) => Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].recipe?.out[g]);
  const seq = (g, depth = 0) => {
    const p = maker(g);
    if (!p || depth > 5) return [];
    const subs = Object.keys(CONFIG.buildings[p].recipe.in).map((i) => seq(i, depth + 1));
    const len = Math.max(0, ...subs.map((x) => x.length));
    const merged = [];
    for (let k = 0; k < len; k++) {
      const st = { b: [], g: [] };
      for (const x of subs) {
        const e = x[k - (len - x.length)];
        if (e) { st.b.push(...(e.b ?? [])); st.g.push(...(e.g ?? [])); }
      }
      merged.push(st.b.length ? { b: st.b } : { g: st.g });
    }
    return [...merged, { b: [p] }, { g: [g] }];
  };
  return [...seq(ammo), { b: [towerType] }];
}

/**
 * QA 2026-12-01: the first missing link of the chain behind ammo good g. Walks from the ammo to the raw goods
 * through the online producers. Returns { good, maker, offline } – no online maker of `good` exists
 * (offline: one stands outside the network) – or null when every link of the chain stands in the network.
 */
export function missingLink(state, g) {
  const list = producers(state, null);
  const walk = (good, depth) => {
    if (depth > 6) return null;
    const makers = list.filter((p) => p.r.out[good]);
    if (!makers.length) {
      const maker = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].recipe?.out[good]);
      if (!maker) return null;
      return { good, maker, offline: state.buildings.some((b) => b.type === maker) };
    }
    for (const i of Object.keys(makers[0].r.in)) {
      const m = walk(i, depth + 1);
      if (m) return m;
    }
    return null;
  };
  return g ? walk(g, 0) : null;
}

/**
 * Texts for a missing link: { act (≤ 32 characters, „Baue ein Sägewerk für Holz“), text („Holz fehlt. Baue ein
 * Sägewerk auf Wald.“), lack („Holz fehlt“) }. Offline: „Baue ein Depot am Sägewerk“.
 */
export function linkAdvice(link) {
  if (!link) return null;
  const L = CONFIG.missingLink;
  const d = CONFIG.buildings[link.maker];
  const neuter = L.neuter.includes(link.maker);
  const good = CONFIG.goods[link.good].name;
  const short = d.short ?? d.name;
  if (link.offline) {
    return {
      lack: `${good} kommt nicht an`,
      act: `Baue ein Depot ${neuter ? 'am' : 'an der'} ${short}`,
      text: `${neuter ? 'Dein' : 'Deine'} ${d.name} liegt außerhalb des Netzes. Baue ein Depot ${neuter ? 'am' : 'an der'} ${short}.`,
    };
  }
  const lack = `${good} ${L.plural.includes(link.good) ? 'fehlen' : 'fehlt'}`;
  const where = d.terrain && L.terrain[d.terrain] ? ` auf ${L.terrain[d.terrain]}` : '';
  const build = `Baue ${neuter ? 'ein' : 'eine'} ${d.name}${where}.`;
  return {
    lack,
    none: `Du hast ${neuter ? 'kein' : 'keine'} ${d.name}.`,
    build,
    act: `Baue ${neuter ? 'ein' : 'eine'} ${short} für ${good}`,
    text: `${lack}. ${build}`,
  };
}

/** Advice for the missing link of the towers in the match (most towers first), or null. */
export function towersLinkAdvice(state) {
  const count = {};
  for (const b of state.buildings) {
    const a = def(b.type).tower?.ammo;
    if (a) count[a] = (count[a] ?? 0) + (b.status === 'noAmmo' ? 2 : 1);
  }
  for (const [g] of Object.entries(count).sort((x, y) => y[1] - x[1])) {
    const adv = linkAdvice(missingLink(state, g));
    if (adv) return adv;
  }
  return null;
}
