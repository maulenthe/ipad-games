// QA 2026-12-01: ammo balance for the build hint (Design-Grundsatz 8). Before the player builds a tower or a
// production building, the hint shows how many units of the ammo the network makes per minute and how
// many the towers need in a fight – now and with the new building. Pure, no DOM.
import { CONFIG } from '../config.js';
import { t, low, indef } from '../i18n.js';
import { def, getNetwork } from './network.js';
import { recipeTime, ammoUse, factoryBranching } from './tech.js';
import { towerStats, statsFor, tiersOf } from './towers.js';
import { rateFactor, ammoFactor } from './service.js';
import { bondMul } from './bonds.js';
import { isUnlocked, checkPlacement, terrainLabel } from './buildings.js';
import { buildRoom } from './challenge.js';
import { getMap } from './map.js';
import { buildCost } from './talents.js';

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
function producers(state, extra, has = null) {
  const net = getNetwork(state);
  const list = [];
  for (const b of state.buildings) {
    // SL-055 map 8: an extractor on a worked-out field makes nothing. has: only buildings of one network (chainplan.js).
    if (def(b.type).recipe && net.online(b) && b.status !== 'depleted' && (!has || has(b))) list.push({ r: def(b.type).recipe, perMin: 60 / recipeTime(state, b) });
  }
  for (const extraType of Array.isArray(extra) ? extra : [extra]) {
    if (!extraType || !def(extraType).recipe) continue;
    list.push({ r: def(extraType).recipe, perMin: 60 / recipeTime(state, { type: extraType }) });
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

/** Estimated fight need of the online towers of good g per minute (constant fire × supply.fightShare). */
function estNeed(state, good) {
  const net = getNetwork(state);
  let need = 0;
  for (const b of state.buildings) {
    if (def(b.type).tower?.ammo === good && net.online(b)) need += towerNeed(state, towerStats(b), rateFactor(state, b) * bondMul(state, b), ammoFactor(state, b));
  }
  return need;
}

/**
 * QA 2026-12-02 (Rostfluss W12): one demand in build hint, upgrade card and wave preview. `needs` is the demand of
 * the next wave with full supply (forecastResult: { bolts: 281 }). With it, need is that measured number and a
 * planned tower or upgrade changes it by its estimate × (measured ÷ estimate). Without it: the estimate.
 * Returns { need, k, measured }.
 */
function needOf(state, good, needs) {
  const est = estNeed(state, good);
  const m = needs?.[good];
  if (m == null) return { need: est, k: 1, measured: false };
  return { need: m, k: est > 0 ? m / est : 1, measured: true };
}

/**
 * Ammo balance of good g: { good, made, need, withNew, newMade, measured } per minute. made: what the chain
 * makes, need: what the online towers use in a fight (measured: from the forecast, needs), withNew: need (tower)
 * or made (producer) with the planned building of type `type`. Returns null for buildings that feed no ammo.
 */
/** QA-Spaß 07.12. („jeder Bau bekommt eine Antwort“): what the chain makes of `good` per minute (rounded). */
export function madeOf(state, good) {
  return Math.round(capacity(producers(state, null), good));
}

export function ammoBalance(state, type, needs = null, good = ammoGoodOf(type)) {
  if (!good) return null;
  const list = producers(state, null);
  const made = capacity(list, good);
  const n = needOf(state, good, needs);
  const d = def(type);
  const res = { good, made: Math.round(made), need: Math.round(n.need), tower: !!d.tower, measured: n.measured };
  if (d.tower) res.withNew = Math.round(n.need + towerNeed(state, statsFor(type, 0, 0)) * n.k);
  else {
    res.newMade = Math.round(capacity(producers(state, type), good));
    if (res.newMade <= res.made) res.missing = missingFor(d);
  }
  const made2 = d.tower ? res.made : res.newMade;
  const need2 = d.tower ? res.withNew : res.need;
  if (need2 > made2) res.fix = fixFor(state, good, d.tower ? [] : [type], made2, need2 - made2);
  if (need2 > made2 && !res.fix) res.alt = altFix(state, good, res.made);
  return res;
}

/**
 * QA 09.12. (Ausgeschöpft W12): no new building closes the gap on a map whose fields run dry (challenge full, fields
 * empty). Then the hint names what still helps: the Sparwerk way at the chain's factories while raw goods arrive,
 * else a depot towards the next field. { text, cost? } or null (other maps).
 */
export function altFix(state, good, made) {
  if (!state.reserves) return null;
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  const chain = tower ? chainStages(tower).flatMap((st) => st.b ?? []) : [];
  const way = CONFIG.factoryWays.findIndex((w) => w.tiers[0].free);
  const works = made > 0 && way >= 0 ? state.buildings.filter((b) => chain.includes(b.type) && b.branch == null && factoryBranching(state, b)) : [];
  if (works.length) {
    const w = CONFIG.factoryWays[way];
    const types = chain.filter((t) => works.some((b) => b.type === t));
    const parts = types.map((t) => fixPart(t, works.filter((b) => b.type === t).length).slice(1)).join(', ');
    return { text: t('{icon} {way} an {parts}', { icon: w.icon, way: w.name, parts }), cost: works.length * w.tiers[0].cost };
  }
  const raw = chain.find((t) => CONFIG.buildings[t].terrain);
  return raw ? { text: t('Depot zum nächsten Feld: {terrain}', { terrain: low(terrainLabel(CONFIG.buildings[raw].terrain)) }) } : null;
}

/**
 * QA 2026-12-02: the ammo balance of a tower upgrade – the same numbers as the build hint. { good, made, need,
 * withUp, fix, measured } per minute: made by the chain, need of the online towers in a fight now and with the
 * next tier of `path` on tower b (needs: see ammoBalance; fix: what closes a gap, fixFor). null for towers without
 * ammo or without a next tier.
 */
export function upgradeBalance(state, b, path, needs = null) {
  const d = def(b.type);
  const good = d.tower?.ammo;
  const tiers = d.paths?.[path]?.tiers;
  if (!good || !tiers) return null;
  const ups = tiersOf(b);
  if (ups[path] >= tiers.length) return null;
  const next = path === 0 ? [ups[0] + 1, ups[1]] : [ups[0], ups[1] + 1];
  const net = getNetwork(state);
  const n = needOf(state, good, needs);
  const now = net.online(b) ? towerNeed(state, towerStats(b), rateFactor(state, b) * bondMul(state, b), ammoFactor(state, b)) : 0;
  const up = towerNeed(state, statsFor(b.type, next[0], next[1]), rateFactor(state, b) * bondMul(state, b), ammoFactor(state, b));
  const made = Math.round(capacity(producers(state, null), good));
  const res = { good, made, need: Math.round(n.need), withUp: Math.round(n.need + (up - now) * n.k), measured: n.measured };
  if (res.withUp > made) res.fix = fixFor(state, good, [], made, res.withUp - made);
  return res;
}

/**
 * QA 2026-12-01: what closes an ammo gap. Each round tries one more of each production building of the chain
 * (alone and together, only unlocked types) on top of the planned ones (`base`) and the rounds before: the
 * cheapest set that closes the rest of the gap ends the search, else the set with the most ammo per gold is added.
 * QA 2026-12-02 (Rostfluss W14): a large gap needs several rounds („+3 Sägewerke, +3 Werkstätten“), at most
 * supply.fixRounds. Returns { types: [type…] (each once, chain order), counts: [n…], gain, cost } per minute,
 * or null if nothing helps (e.g. a missing raw field).
 */
export function fixFor(state, good, base, made, gap) {
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  if (!tower) return null;
  const chain = chainStages(tower).flatMap((st) => st.b ?? []).filter((t) => t !== tower && isUnlocked(state, t));
  const cost = (set) => set.reduce((n, t) => n + buildCost(state, t), 0);
  // QA 09.12. (Ausgeschöpft W12): never more than the challenge allows or than free tiles on fields with reserve left
  const room = new Map(chain.map((t) => [t, Math.min(buildRoom(state, t), fieldRoom(state, t)) - base.filter((x) => x === t).length]));
  const picked = [];
  let gain = 0;
  for (let round = 0; round < CONFIG.supply.fixRounds && gain < gap; round++) {
    let closes = null;
    let best = null;
    for (let mask = 1; mask < 1 << chain.length; mask++) {
      const set = chain.filter((_, i) => mask & (1 << i));
      if (set.some((t) => picked.filter((x) => x === t).length >= room.get(t))) continue;
      const g = Math.round(capacity(producers(state, [...base, ...picked, ...set]), good) - made) - gain;
      if (g <= 0) continue;
      const c = { set, g, cost: cost(set) };
      if (gain + g >= gap) { if (!closes || c.cost < closes.cost || (c.cost === closes.cost && g > closes.g)) closes = c; }
      else if (!best || g / c.cost > best.g / best.cost) best = c;
    }
    const pick = closes ?? best;
    if (!pick) break;
    picked.push(...pick.set);
    gain += pick.g;
  }
  if (!picked.length) return null;
  const types = chain.filter((t) => picked.includes(t));
  return { types, counts: types.map((t) => picked.filter((x) => x === t).length), gain, cost: cost(picked) };
}

/** Free tiles for extractor `type` on fields that still hold a reserve (map 8 and 14), else Infinity. */
function fieldRoom(state, type) {
  if (!state.reserves || !CONFIG.buildings[type].terrain) return Infinity;
  const map = getMap(state.mapId);
  let n = 0;
  for (let row = 0; row < map.rows; row++) for (let col = 0; col < map.cols; col++) if (checkPlacement(state, type, col, row, false).ok) n++;
  return n;
}

/** „+3 Sägewerke“ / „+1 Werkstatt“ for type t (count n), with supply.plural. */
export function fixPart(t, n) {
  const d = CONFIG.buildings[t];
  return `+${n} ${n > 1 ? (CONFIG.supply.plural[t] ?? d.short ?? d.name) : (d.short ?? d.name)}`;
}

/**
 * QA 2026-12-02: level of a build balance (ammoBalance with `next` from the forecast of the next wave):
 * 'short' (red, need over made and the forecast shows empty towers or there is none), 'tight' (amber, need over
 * made but the forecast shows no empty tower), 'idle' (no need yet), 'ok'.
 */
/**
 * QA 15.12. (Gletscher W17 after the chain plan): the forecast of the next wave for the build bar. A wave that costs no ♥
 * is 'ok' (amber „knapp“), even when a tower runs dry for a while – else the bar says „zu wenig“ beside „✓ hält“.
 */
export function forecastNext(f) {
  return f.ok || !(f.lives > 0) ? 'ok' : 'short';
}

/**
 * QA-SOFORT 15.12. (Gletscher W20: „Schrapnell reicht“, then 7 flak stood empty): when the forecast saw the works of
 * this tower's ammo short of an input (sim/airstarve.js), the bar counts what it really made, not what its recipe could
 * make, and names the gap („Flakwerk bekommt zu wenig Eisen“). Returns b.
 */
export function starveBalance(b, starve) {
  if (!b?.tower || !starve || !CONFIG.buildings[starve.maker].recipe.out[b.good] || starve.made >= b.made) return b;
  const good = low(CONFIG.goods[starve.good]?.name ?? starve.good);
  return Object.assign(b, { made: starve.made, fix: null, alt: null, starve: t('{maker} bekommt zu wenig {good}', { maker: CONFIG.buildings[starve.maker].name, good }) });
}

/**
 * QA-SOFORT 15.12. (Gletscher W20): the card of the root that „Mine ›“ chose (starve.root) speaks of the air works,
 * not of the first ammo down its recipe: „Schrapnell pro Minute“ with what the works really made (starve.made) and
 * what one more root brings (starve.gain), and the note „Flakwerk bekommt zu wenig Eisen“. b: ammoBalance of the
 * root for the works' ammo.
 */
export function rootBalance(b, starve) {
  if (!b || b.tower || !starve) return b;
  const made = starve.made;
  const newMade = made + (starve.gain ?? 0);
  const good = CONFIG.goods[starve.good]?.name ?? starve.good;
  return Object.assign(b, { made, newMade, missing: undefined, fix: null, alt: null,
    starve: t('{maker} bekommt zu wenig {good}', { maker: CONFIG.buildings[starve.maker].name, good: low(good) }) });
}

export function balanceLevel(b) {
  const made = b.tower ? b.made : b.newMade;
  const need = b.tower ? b.withNew : b.need;
  if (need > made) return b.next === 'ok' ? 'tight' : 'short';
  return need === 0 ? 'idle' : 'ok';
}

/**
 * „Zu wenig Bolzen: baue ein Sägewerk“ for a gap between made and need per minute (fixFor), or null.
 * One text for the wave preview, the wave report and the defeat (QA 2026-12-02). { act (≤ 32), hint, text, types,
 * counts, cost }. QA 2026-12-02 (Rostfluss W14): a gap that needs more than one of a building names the number
 * and the price – „Zu wenig Bolzen: +3 Sägewerke, +3 Werkstätten (225 Gold)“, with the missing gold if any.
 */
export function fixAdvice(state, good, made, need) {
  const fix = fixFor(state, good, [], made, need - made);
  if (!fix?.types.length) return null;
  const name = low(CONFIG.goods[good].name);
  const out = { types: fix.types, counts: fix.counts, cost: fix.cost, gain: fix.gain };
  if (fix.counts.some((n) => n > 1)) {
    const parts = fix.types.map((t, i) => fixPart(t, fix.counts[i]));
    const lack = fix.cost - Math.floor(state.gold ?? 0);
    const price = lack > 0 ? t('{cost} Gold, fehlen {lack}', { cost: fix.cost, lack }) : t('{cost} Gold', { cost: fix.cost });
    const hint = t('Zu wenig {good}: {parts} ({price})', { good: name, parts: parts.join(', '), price });
    const act = t('Mehr {good}: {parts}', { good: name, parts: parts.join(' ') });
    return { ...out, act: act.length <= 32 ? act : parts.join(' '), hint, text: `${hint}.` };
  }
  const names = fix.types.map((x) => low(def(x).short ?? def(x).name));
  const one = fix.types.length === 1 ? indef(names[0], CONFIG.missingLink.neuter.includes(fix.types[0]) ? 'ein' : 'eine') : names.join(' + ');
  const hint = t('Zu wenig {good}: baue {one}', { good: name, one });
  const more = t('Mehr {good}: baue {one}', { good: name, one });
  const act = hint.length <= 32 ? hint : more.length <= 32 ? more : t('Baue {one}', { one });
  return { ...out, act, hint, text: `${hint}.` };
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
 * through the online producers. Returns { good, maker, offline, depleted } – no online maker of `good` exists
 * (offline: one stands outside the network; depleted: its field is worked out, SL-055) – or null when every link of the chain stands in the network.
 * QA-SOFORT 17.12. (Nordlager W4): has = only producers of one network (the camp of the tower, sim/chainplan.js) count;
 * a maker in the other camp is missing here, not offline.
 */
export function missingLink(state, g, has = null) {
  const list = producers(state, null, has);
  const net = has ? getNetwork(state) : null;
  const walk = (good, depth) => {
    if (depth > 6) return null;
    const makers = list.filter((p) => p.r.out[good]);
    if (!makers.length) {
      const maker = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].recipe?.out[good]);
      if (!maker) return null;
      const offline = state.buildings.some((b) => b.type === maker && b.status !== 'depleted' && !net?.online(b));
      const link = { good, maker, offline };
      if (!offline && state.buildings.some((b) => b.type === maker && b.status === 'depleted')) link.depleted = true;
      return link;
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
  const short = low(d.short ?? d.name);
  const name = low(d.name);
  if (link.offline) {
    return {
      lack: t('{good} kommt nicht an', { good }),
      act: neuter ? t('Baue ein Depot am {short}', { short }) : t('Baue ein Depot an der {short}', { short }),
      text: neuter ? t('Dein {name} liegt außerhalb des Netzes. Baue ein Depot am {short}.', { name, short })
        : t('Deine {name} liegt außerhalb des Netzes. Baue ein Depot an der {short}.', { name, short }),
    };
  }
  const lack = L.plural.includes(link.good) ? t('{good} fehlen', { good }) : t('{good} fehlt', { good });
  if (link.depleted) {
    // SL-055 map 8: the field under the extractors is worked out – the next field, not a depot, is the step.
    // QA 2026-12-04: none + build make a whole sentence on the end screen (breach.js), never „undefined“.
    return {
      lack,
      none: L.emptyFields[d.terrain] ?? L.emptyFields.other,
      build: t('Reiß die leeren Werke ab und baue auf dem nächsten Feld neu.'),
      act: neuter ? t('Baue ein {short} auf neuem Feld', { short }) : t('Baue eine {short} auf neuem Feld', { short }),
      text: t('{lack}: Das Feld ist leer. Reiß das leere Werk ab und baue auf dem nächsten Feld.', { lack }),
    };
  }
  const where = d.terrain && L.terrain[d.terrain] ? ` ${t('auf {terrain}', { terrain: L.terrain[d.terrain] })}` : '';
  const art = neuter ? 'ein' : 'eine';
  const build = t('Baue {one}{where}.', { one: indef(name, art), where });
  return {
    lack,
    none: neuter ? t('Du hast kein {name}.', { name }) : t('Du hast keine {name}.', { name }),
    build,
    act: t('Baue {one} für {good}', { one: indef(short, art), good: low(good) }),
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
