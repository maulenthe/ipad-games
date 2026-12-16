// Defeat on the map (SL-024 part 2, CEO 2026-11-29): where did the front break, and why?
// Pure: reads the state, changes nothing. main.js / render.js show the result after a defeat:
// the gate with a red label, towers without ammo with a red ring, the last gap before the gate as a red stretch.
import { CONFIG } from '../config.js';
import { t, low, LANG, int } from '../i18n.js';
import { getMap, gateSpot, exitRoute, routeLen, pointOnPath } from './map.js';
import { def, centerOf } from './network.js';
import { towerStats, towerRange, topTier } from './towers.js';
import { isAir } from './combat.js';
import { buildCost } from './talents.js';
import { modMul } from './modifiers.js';
import { ensureStats, topLeak, armorCut, spareGold, counterTip, counterShort, counterTower } from './stats.js';
import { startLives } from './difficulty.js';
import { towerRoom, crossbowRoom, buildLimit, gateLeak } from './challenge.js';
import { waveStorms } from './waves.js';
import { missingLink, linkAdvice, ammoBalance, fixAdvice } from './supply.js';
import { checkPlacement } from './buildings.js';
import { steerOf } from './steer.js';
import { coldOil, frozenFor } from './coldoil.js';

/**
 * POLISH (QA 12.12., Polarnacht W18: preview „✗ Granaten fehlen“, defeat „Durchbruch: Netz zu langsam“ – two names for
 * one cause): the defeat title of an ammo breach in the words of the preview (wavebar.js ammoWord); the reason follows in the text.
 */
export function lackTitle(good) {
  const name = CONFIG.goods[good]?.name;
  if (!name) return t('Durchbruch: leere Türme');
  return t('Durchbruch: {what}', { what: CONFIG.missingLink.plural.includes(good) ? t('{good} fehlen', { good: name }) : t('{good} fehlt', { good: name }) });
}

const B = CONFIG.breach;

/** Seconds for texts: "7 s" (QA 2026-12-01: time in reach). */
export const fmtSeconds = (s) => `${Math.round(s)} s`;

/** Reach of every tower: { id, x, y, r, min } in tiles (range incl. signal bonus). */
function reaches(state) {
  const out = [];
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    out.push({ id: b.id, x: c.x, y: c.y, r: towerRange(state, b, t), min: t.minRange ?? 0 });
  }
  return out;
}

function covered(list, x, y) {
  for (const t of list) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d <= t.r + 1e-9 && d >= t.min) return true;
  }
  return false;
}

/**
 * Path coverage: share of the path (inside the map) that at least one tower reaches, and the gaps
 * (stretches of at least gapMin tiles without a tower). A gap: { route, len, end, pts } – end = distance of
 * its end from the gate along the route (0 = it reaches the gate), pts = sample points [x, y] for drawing.
 */
export function pathCoverage(state) {
  const map = getMap(state.mapId);
  const list = reaches(state);
  const inside = (x, y) => x >= 0 && y >= 0 && x <= map.cols && y <= map.rows;
  let all = 0;
  let hit = 0;
  const gaps = [];
  const reach = []; // per enemy route: tiles of its whole way (shared tail included) in reach of a tower
  map.routes.forEach((route, ri) => {
    const { pts, segLen, len } = route;
    const jd = route.junction ? junctionDistance(route) : Infinity; // after the junction the stretch belongs to route 0
    let run = null;
    let own = 0;
    const close = () => { if (run && run.pts.length * B.step >= B.gapMin) gaps.push(run); run = null; };
    let start = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const l = segLen[i - 1];
      for (let s = 0; s < l; s += B.step) {
        const d = start + s;
        const x = x0 + ((x1 - x0) * s) / l;
        const y = y0 + ((y1 - y0) * s) / l;
        if (!inside(x, y)) { close(); continue; }
        const hitHere = covered(list, x, y);
        if (hitHere) own++;
        if (d >= jd) { close(); continue; }
        all++;
        if (hitHere) { hit++; close(); continue; }
        run ??= { route: ri, pts: [] };
        run.pts.push([x, y]);
        run.end = len - d;
      }
      start += l;
    }
    close();
    reach.push(own * B.step);
  });
  for (const g of gaps) g.len = g.pts.length * B.step;
  // QA 2026-12-01 (Messingküste): towers at a junction cover every route that runs through it. The weakest
  // route decides: how long a standard enemy walks in reach on it (seconds, CONFIG.breach.refEnemy speed).
  const speed = CONFIG.enemies[B.refEnemy].speed * modMul(state, 'enemySpeed');
  const seconds = reach.map((t) => t / speed);
  const weakest = seconds.reduce((a, b, i) => (b < seconds[a] ? i : a), 0);
  return { share: all ? hit / all : 0, gaps, seconds, weakest, inReach: seconds[weakest] ?? 0 };
}

/**
 * QA 2026-12-01: what the build phase shows before a wave – { seconds, low, route, gaps, share } or null
 * outside the build phase or without a tower (then the whole path would be red, which says nothing new).
 * seconds: how long a standard enemy walks in reach on its weakest route (shared stretches count for every
 * route that uses them). low: below CONFIG.breach.coverLowSeconds – the defeat would blame the reach.
 * gaps: red dashes only on low routes (with the shared tail they walk), none when every route is in reach long enough.
 */
/**
 * Guide value for „In Reichweite“ before the next wave (s): the first waves need less (CONFIG.preview.coverEarly),
 * so the preview does not ask for a tower the wave does not need.
 */
export function coverGoal(state) {
  const P = CONFIG.preview;
  return state.wave + 1 <= P.coverEarly.untilWave ? Math.max(P.coverEarly.seconds, B.coverLowSeconds) : P.coverGoodSeconds;
}

export function coverageHint(state) {
  if (state.phase !== 'build') return null;
  if (!state.buildings.some((b) => def(b.type).tower)) return null;
  const cov = pathCoverage(state);
  const low = cov.inReach < B.coverLowSeconds;
  // QA 2026-12-01: three levels so one glance tells whether the value is enough (red / orange / green).
  const goal = coverGoal(state);
  const level = low ? 'low' : cov.inReach < goal ? 'fair' : 'good';
  // Advice that keeps the challenge: at the tower limit only upgrades, at the crossbow limit another tower.
  const gaps = low ? lowGaps(state, cov) : [];
  // QA 2026-12-02: no red stretch lies in the network → a depot first (a tower there cannot be built yet).
  const advice = level === 'good' ? null
    : (low && depotStep(state, gaps)) || (towerRoom(state) === 0 ? 'upgrade' : crossbowRoom(state) === 0 ? 'tower' : 'crossbow');
  return { seconds: cov.inReach, goal, low, level, advice, route: cov.weakest, share: cov.share, gaps, gold: coverGold(state, advice) };
}

/**
 * QA 2026-12-02 (Kohlental W4): the reach is short and the gold lies idle – the preview says it before the wave,
 * not only the report after the lost lives. { gold, towers, tower, depot } or null when the gold buys fewer than
 * CONFIG.preview.idleTowers towers (the challenge room counts; a depot first costs its price).
 */
export function coverGold(state, advice) {
  if (!['crossbow', 'tower', 'depot'].includes(advice)) return null;
  const cost = buildCost(state, 'crossbow');
  const depot = advice === 'depot';
  const free = Math.max(0, state.gold - (depot ? buildCost(state, 'depot') : 0));
  const room = advice === 'tower' ? towerRoom(state) : crossbowRoom(state);
  const towers = Math.min(Math.floor(free / cost), room);
  if (towers < CONFIG.preview.idleTowers) return null;
  return { gold: Math.floor(state.gold), towers, tower: advice === 'tower', depot };
}

/** Gaps on the routes whose enemies stay too short in reach; a branch also gets the shared tail of route 0. */
function lowGaps(state, cov) {
  const map = getMap(state.mapId);
  const lowRoutes = cov.seconds.map((s, i) => (s < B.coverLowSeconds ? i : -1)).filter((i) => i >= 0);
  let tail = lowRoutes.includes(0) ? Infinity : 0; // length of route 0 (from its exit) that low branches walk
  for (const i of lowRoutes) {
    const r = map.routes[i];
    if (r.junction) tail = Math.max(tail, r.len - junctionDistance(r));
  }
  return cov.gaps.filter((g) => lowRoutes.includes(g.route) || (g.route === 0 && g.end < tail));
}

/**
 * SL-032 map 5 (two fronts): the exit where the front broke – the one the most advanced enemy heads
 * for. Maps with one exit: always route 0.
 */
function brokenExit(state, map) {
  let best = null;
  let bestT = -1;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const t = e.pos / routeLen(map, e.route);
    if (t > bestT) { bestT = t; best = e; }
  }
  return best ? exitRoute(map, best.route) : 0;
}

/** Distance along a branch route to its junction with the main path. */
function junctionDistance(route) {
  const [jx, jy] = route.junction;
  let acc = 0;
  for (let i = 1; i < route.pts.length; i++) {
    acc += route.segLen[i - 1];
    if (route.pts[i][0] === jx && route.pts[i][1] === jy) return acc;
  }
  return Infinity;
}

/** Share of tower time with ammo in the last wave (falls back to the whole match). */
function lastSupply(state) {
  const s = ensureStats(state);
  const h = s.history;
  const e = h[h.length - 1];
  const p = h.length > 1 ? h[h.length - 2] : null;
  let tower = s.towerTime;
  let ready = s.readyTime;
  if (e && e.wave === state.wave && e.towerTime !== undefined) {
    tower = e.towerTime - (p?.towerTime ?? 0);
    ready = e.readyTime - (p?.readyTime ?? 0);
  }
  return tower > 0 ? ready / tower : 1;
}

/** The building type that makes `good` (first recipe with that output), e.g. bolts -> boltshop. */
function makerOf(good) {
  return Object.keys(CONFIG.buildings).find((k) => CONFIG.buildings[k].recipe?.out?.[good]) ?? null;
}

/**
 * QA 2026-11-30: one clear supply reason for empty towers. The ammo most empty towers wait for and
 * whether its maker exists: { good, tower, maker, missing } or null.
 */
export function supplyGap(state, emptyIds) {
  const count = {};
  for (const b of state.buildings) {
    if (!emptyIds.includes(b.id)) continue;
    const t = def(b.type).tower;
    const k = `${t.ammo}:${b.type}`;
    count[k] = (count[k] ?? 0) + 1;
  }
  const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const [good, tower] = top[0].split(':');
  const maker = makerOf(good);
  return { good, tower, maker, missing: !!maker && !state.buildings.some((b) => b.type === maker) };
}

/**
 * QA 2026-12-02 (Messingküste, Welle 10): seconds a tower must stand empty in the running or lost wave to count
 * as empty – CONFIG.stats.drySeconds, in longer waves CONFIG.breach.dryWaveShare of the wave time.
 * 3 s of a 90 s wave are no reason for a defeat.
 */
export function dryMinSeconds(state) {
  return Math.max(CONFIG.stats.drySeconds, (state.waveTime ?? 0) * B.dryWaveShare);
}

/**
 * QA 2026-12-02: ids of the towers that stood empty (no ammo or no network) for at least dryMinSeconds
 * in the running or just lost wave. After a defeat the wave report already holds them (stats reset waveDry).
 */
export function dryInWave(state) {
  const s = state.stats;
  const min = dryMinSeconds(state);
  const ids = new Set();
  const e = s?.history?.[s.history.length - 1];
  if (e && e.wave === state.wave && e.dry) {
    for (const d of e.dry.list ?? [{ id: e.dry.id, secs: e.dry.secs }]) if ((d.secs ?? min) >= min) ids.add(d.id);
  }
  for (const [id, secs] of Object.entries(s?.waveDry ?? {})) if (secs >= min) ids.add(Number(id));
  return ids;
}

/**
 * QA 2026-12-02 (Kupferschlucht): share (0..1) of the gap's points that a crossbow could reach from a free
 * tile in the network right now. 0 = the whole red stretch lies outside the network.
 */
export function gapNetShare(state, gap) {
  if (!gap?.pts?.length) return 1;
  const r = CONFIG.buildings.crossbow.tower.range;
  const tiles = new Map(); // tile key -> placement ok
  let hit = 0;
  for (const [x, y] of gap.pts) {
    let ok = false;
    for (let row = Math.floor(y - r); row <= Math.ceil(y + r) && !ok; row++) {
      for (let col = Math.floor(x - r); col <= Math.ceil(x + r) && !ok; col++) {
        if (Math.hypot(col + 0.5 - x, row + 0.5 - y) > r) continue;
        const k = col * 1000 + row;
        if (!tiles.has(k)) tiles.set(k, checkPlacement(state, 'crossbow', col, row).ok);
        ok = tiles.get(k);
      }
    }
    if (ok) hit++;
  }
  return hit / gap.pts.length;
}

/** The red stretch counts as outside the network when less than CONFIG.breach.netShare of it can get a tower. */
export function gapOffNet(state, gap) {
  return !!gap?.pts?.length && gapNetShare(state, gap) < B.netShare;
}

/**
 * QA 2026-12-02: the first step when no gap can get a tower yet (not one point of any gap in reach of a free
 * tile in the network; stricter than the defeat, so the first minutes keep "Baue eine Armbrust"). null = towers fit now;
 * 'depot' = build a depot towards the red stretch; 'depotMove' = the depot limit of the challenge is reached,
 * tear one down and build it towards the red stretch.
 */
export function depotStep(state, gaps) {
  if (!gaps.length || !gaps.every((g) => gapNetShare(state, g) === 0)) return null;
  return buildLimit(state, 'depot')?.full ? 'depotMove' : 'depot';
}

/**
 * QA 2026-12-06 (Frostsee W10): the air-only towers (flak) stood empty and flyers cost the most lives. 3 dry flak
 * among many full crossbows stay under emptyShare of all towers, but they are the air front. Ids or [].
 */
export function airDry(state, dried) {
  const air = state.buildings.filter((b) => def(b.type).tower?.air);
  const leak = topLeak(ensureStats(state));
  if (!air.length || !leak || !CONFIG.enemies[leak.type]?.air) return [];
  const dry = air.filter((b) => b.status === 'offline' || dried.has(b.id)).map((b) => b.id);
  return dry.length / air.length >= B.emptyShare ? dry : [];
}

/**
 * QA 2026-12-06 (Frostsee, Probe Werk-Vorrang): the chain of `good` stands, but every maker of it shares an input
 * with a factory that is served first (no ★ Vorrang). Returns { maker, taker, input } (building types, good) or null.
 */
export function steerStarve(state, good) {
  const makers = state.buildings.filter((b) => def(b.type).recipe?.out?.[good] && b.status !== 'offline');
  if (!makers.length) return null;
  let hit = null;
  for (const b of makers) {
    const s = steerOf(state, b);
    if (!s || s.prio || !s.taker) return null;
    hit ??= { maker: b.type, taker: s.taker.type, input: s.taker.good };
  }
  return hit;
}

/** A building with its definite article and pronoun: de „das Flakwerk“/„ihm“ (CONFIG.missingLink.neuter) or „die Gießerei“/„ihr“, en „the flak works“/„it“. */
function named(type) {
  const name = low(def(type).name);
  if (LANG === 'en') return { the: `the ${name}`, it: 'it' };
  const neuter = CONFIG.missingLink.neuter.includes(type);
  return { the: `${neuter ? 'das' : 'die'} ${name}`, it: neuter ? 'ihm' : 'ihr' };
}

/**
 * The ★ step of steerStarve: { why, act, short (≤ 32, the warning line) }. now: the warning in the wave (QA 14.12.,
 * Frostsee W18: it asked for a new Zeche + Schmelze + Gießerei, though all three stood and the ★ was the cause).
 */
export function steerWords(st, airOnly, now = false) {
  const m = named(st.maker);
  const good = low(CONFIG.goods[st.input]?.name ?? st.input);
  const vals = { Maker: m.the[0].toUpperCase() + m.the.slice(1), maker: m.the, it: m.it, taker: named(st.taker).the, good };
  const why = now ? t('{Maker} bekommt zu wenig {good}, denn {taker} ist vorher dran.', vals)
    : t('{Maker} bekam zu wenig {good}, denn {taker} ist vorher dran.', vals);
  const act = airOnly ? t('Tippe vor Luft-Wellen {maker} an und gib {it} ★ Vorrang.', vals)
    : t('Tippe {maker} an und gib {it} ★ Vorrang.', vals);
  return { why, act, short: t('★ Vorrang an {maker}', vals) };
}

/** The defeat text of steerStarve: title and text with the Vorrang step. */
export function steerText(state, st, head, airOnly) {
  const w = steerWords(st, airOnly);
  const good = low(CONFIG.goods[st.input]?.name ?? st.input);
  return { title: t('Durchbruch: {maker} ohne {good}', { maker: def(st.maker).name, good }), text: `${head} ${w.why} ${w.act}` };
}

/**
 * QA 14.12. (Frostsee W18, ★ at the flak works): 4 crossbows and 4 mortars stood empty, the tie named bolts
 * („+5 Sägewerke“) – but the foundry waited behind the ★ and a ★ at the foundry held the wave without loss.
 * Of the empty towers, the gap whose makers wait behind a ★ (steerStarve) comes first; else supplyGap.
 */
function steerFirstGap(state, ids) {
  const ammo = (id) => def(state.buildings.find((b) => b.id === id)?.type)?.tower?.ammo;
  for (const good of new Set(ids.map(ammo))) {
    if (good && steerStarve(state, good)) return supplyGap(state, ids.filter((id) => ammo(id) === good));
  }
  return supplyGap(state, ids);
}

/**
 * Clean-Pass (QA 2026-12-03): „Zu wenig Bolzen: +6 Sägewerke (…).“ → „Baue +6 Sägewerke (…).“,
 * „Zu wenig Bolzen: baue ein Sägewerk.“ → „Baue ein Sägewerk.“ (the box title already names the good).
 */
export function fixStep(text, goodName) {
  // English: „Not enough bolts: build a sawmill.“ → „Build a sawmill.“ (fixAdvice names the good in lower case).
  const rest = text.replace(t('Zu wenig {good}: ', { good: low(goodName) }), '');
  if (rest === text) return text;
  return rest.startsWith(t('baue ')) ? `${rest[0].toUpperCase()}${rest.slice(1)}` : t('Baue {one}', { one: rest });
}

/**
 * Why and where the front broke. Returns
 * { reason: 'none' | 'ammo' | 'range' | 'power', title, text, gate: { x, y }, empty: [tower ids], gap, cover, supply }.
 * gap = the uncovered stretch closest to the gate (or null). Texts follow GLOSSAR.md.
 * QA 2026-12-02 (Kohlental W13): needs = the measured demand of the lost wave with full supply (forecastResult.needs),
 * so the defeat names the same amount and price as the wave preview. With the reason 'ammo' the report has
 * fix = { types, counts, cost } (fixAdvice) for the gold line of the end screen.
 */
/**
 * POLISH 1 „Was fehlt?“ (QA 03.12., Kohlental W10: the preview said „Bolzen fehlen“, the defeat „Türme zu schwach“):
 * one rule for preview and defeat. The supply is the cause when the towers had ammo less than B.supplyLow of their
 * fire time, or when at least B.emptyShare of them stood empty. supply 0..1, empty/towers: counts.
 */
export function ammoIsCause(supply, empty, towers) {
  return empty > 0 && (supply < B.supplyLow || (towers > 0 && empty / towers >= B.emptyShare));
}

/**
 * QA 08.12. (Vorposten W12: „Bolzen fehlen“, but 4× „Durchschlag“ held the wave): armour took at least B.armorShare
 * of the tower damage in the wave. Then the hits bounce off – the empty towers only fired on longer – and that cause
 * wins before the supply in preview and defeat. Reads the history entry of this wave (after it ended) or the running
 * wave. Returns { share, type, good, up } (up = the upgrade of `type` that breaks armour, or null) or null.
 */
export function armorCause(state) {
  const s = ensureStats(state);
  const e = s.history[s.history.length - 1];
  const a = e?.wave === state.wave ? e.armor : armorCut(s.waveArmor);
  if (!a || a.share < B.armorShare) return null;
  const d = def(a.type);
  const up = (d.paths ?? []).flatMap((p) => p.tiers).find((x) => x.add?.pierce)?.name ?? null;
  return { ...a, good: d.tower?.ammo ?? null, up };
}

/** „Bolzen prallen ab“ / „Bolts bounce off“ for the armour cause a (armorCause). */
export function armorWord(a) {
  return t('{good} prallen ab', { good: CONFIG.goods[a.good]?.name ?? t('Treffer') });
}

/** Player name of gate `i` of the map (Hafenfestung: Nordtor, Mitteltor, Südtor), else „Tor“. */
function gateName(mapId, i) {
  return CONFIG.maps[mapId]?.gateNames?.[i] ?? CONFIG.gateSign.name;
}

/**
 * QA 08.12. (Hafenfestung W18, Probe „Sturm auf ein Tor“: the folded preview said „! Munition knapp“, the wave cost
 * all 15 ♥): the storm of the forecast copy `s` at the end of its wave whose gate lost the most lives, when that is at
 * least B.stormShare of the lives the wave cost. `before`: the live state (gate leaks before the wave).
 * { front, type, count, lives, gate } or null.
 */
export function stormCause(before, s) {
  const storms = waveStorms(s.wave, s);
  if (!storms.length) return null;
  const map = getMap(s.mapId);
  const lost = (r) => gateLeak(s, r) - gateLeak(before, r);
  let total = 0;
  for (const r of Object.keys(s.stats?.gateLeak ?? {})) total += lost(r);
  let best = null;
  for (const st of storms) {
    const n = lost(exitRoute(map, st.front));
    if (n > 0 && (!best || n > best.lives)) best = { ...st, lives: n };
  }
  if (!best || best.lives < total * B.stormShare) return null;
  return { ...best, gate: gateName(s.mapId, exitRoute(map, best.front)) };
}

/** „Sturm Nordtor“ – the short cause of the folded preview line (stormCause). */
export function stormWord(st) {
  return t('Sturm {gate}', { gate: st.gate });
}

/** „Sturm am Nordtor: 36 Schildträger“ – the cause line of the open preview (stormCause). */
export function stormLine(st) {
  return t('Sturm am {gate}: {n} {enemies}', { gate: st.gate, n: st.count, enemies: CONFIG.enemies[st.type]?.plural ?? def(st.type).name });
}

/**
 * QA 09.12. (Polarnacht W25, Probe Meisterstufe: „Prognose und Endfenster nennen die falsche Ursache“): the wave fell
 * because a boss died near the gate and its brood (the swarms it releases) ran through – not the supply, not the
 * armour (it took 2 % of the damage). The hard line holds because its heavy hits fell the boss half a map earlier.
 * `state`: after the wave (history entry of state.wave) or while it runs (waveBrood); `lost`: lives the wave cost.
 * { boss, n, brood, lives, hard } when the brood cost at least B.broodShare of them, else null.
 * n/brood: count and type of the largest brood; hard: names of the heavy-hit tiers the player can buy.
 */
export function broodCause(state, lost) {
  const s = ensureStats(state);
  const e = s.history[s.history.length - 1];
  const by = (e?.wave === state.wave ? e.brood : s.waveBrood) ?? {};
  let boss = null;
  for (const k of Object.keys(by)) if (!boss || by[k] > by[boss]) boss = k;
  if (!boss || !(lost > 0) || by[boss] < B.broodShare * lost) return null;
  const [brood, n] = (CONFIG.enemies[boss].spawnOnDeath ?? []).reduce((a, x) => (x[1] > a[1] ? x : a), [null, 0]);
  // Probe „Feuer am Osttor“ (13.12., Polarnacht): with chain C open the flamer is the second answer – its cone
  // burns the whole brood at the gate (fire: true).
  // Stufe 2 (QA 13.12.): on frozen oil (sim/coldoil.js) the step names the lead time until a pump runs (cold: waves).
  const cold = coldOil(state) && !state.buildings.some((x) => def(x.type).terrain === 'oil' && frozenFor(state, x) === 0) ? coldOil(state) : 0;
  return { boss, n, brood, lives: by[boss], hard: hardTiers(state), fire: !!state.tech?.chainC, cold };
}

/** Names of the heavy-hit tiers (path 0, highest tier this match allows) of the towers in B.broodTowers. */
function hardTiers(state) {
  const top = topTier(state);
  return B.broodTowers.map((type) => def(type).paths?.[0]?.tiers?.[Math.min(top, 3) - 1]?.name).filter(Boolean);
}

/** „Dampfkoloss fällt zu spät“ – the short cause of the folded preview (broodCause). */
export function broodWord(b) {
  return t('{boss} fällt zu spät', { boss: CONFIG.enemies[b.boss].name });
}

/** „Dampfkoloss fällt zu spät: 12 Schwärme laufen durch“ – the cause line of the open preview (broodCause). */
export function broodLine(b) {
  return t('{boss} fällt zu spät: {n} {enemies} laufen durch', { boss: CONFIG.enemies[b.boss].name, n: b.n, enemies: low(CONFIG.enemies[b.brood]?.plural ?? def(b.brood).name) }); // POLISH (QA 13.12.): „12 swarms“
}

/**
 * „Schwere Treffer holen ihn früher vom Weg: „Großkaliber“, „Scharfschütze“.“ – the step for a brood cause; with chain C
 * open (b.fire) the flamer follows as the second way.
 */
export function broodAct(b) {
  const hard = t('Schwere Treffer holen ihn früher vom Weg: {tiers}.', { tiers: b.hard.map((name) => t('„{name}“', { name })).join(', ') });
  if (!b.fire) return hard;
  if (b.cold) return `${hard} ${t('Ein Flammenwerfer am Tor verbrennt die Brut, aber das Öl taut erst {n} Wellen nach dem Bau der Pumpe.', { n: b.cold })}`;
  return `${hard} ${t('Oder ein Flammenwerfer am Tor verbrennt die Brut.')}`;
}

/**
 * The same rule on a forecast with empty towers (sim/forecast.js: lost = % of fire time without ammo, list = dry
 * towers, waveTime). Dry flak against flyers counts like airDry: at least B.emptyShare of the air towers. false for f.ok.
 */
export function forecastAmmoCause(state, f) {
  if (!f || f.ok || f.armor) return false; // QA 08.12.: bouncing hits come first (armorCause)
  // QA-SOFORT 14.12. (Eisgang W23): full ammo saves most of the lost lives – then more supply is the lever, whatever
  // the dry share (16 crossbows dry 18 % of the wave: −12 ♥, with full ammo 0 ♥).
  if (f.fullLives != null && f.lives > 0 && f.lives - f.fullLives >= f.lives * B.fullSaves) return true;
  // like dryInWave: a tower counts as empty from dryMinSeconds of the (forecast) wave on
  const min = Math.max(CONFIG.stats.drySeconds, (f.waveTime ?? 0) * B.dryWaveShare);
  const ids = new Set((f.list ?? []).filter((x) => (x.secs ?? min) >= min).map((x) => x.id));
  let towers = 0;
  let air = 0;
  let dryAir = 0;
  for (const b of state.buildings) {
    const tw = def(b.type).tower;
    if (!tw) continue;
    towers++;
    if (tw.air) { air++; if (ids.has(b.id)) dryAir++; }
  }
  if (air && dryAir / air >= B.emptyShare) return true;
  const supply = f.lost != null ? 1 - f.lost / 100 : 0;
  return ammoIsCause(supply, ids.size, towers);
}

/**
 * QA 08.12. (Hafenfestung W18): the defeat window names the storm first when the lost wave stormed the gate that broke
 * („Durchbruch: Sturm am Nordtor“); the cause found by causeReport stays as the second sentence.
 */
export function breachReport(state, needs = null, prefer = null) {
  const r = causeReport(state, needs, prefer);
  const map = getMap(state.mapId);
  const st = waveStorms(state.wave, state).filter((x) => exitRoute(map, x.front) === r.gate.route).sort((a, b) => b.count - a.count)[0];
  if (!st) return broodReport(state, r);
  const gate = gateName(state.mapId, r.gate.route);
  const head = t('{n} {enemies} stürmten nur das {gate}. Sieh vor jeder Welle auf die Zahlen je Front.', { n: st.count, enemies: CONFIG.enemies[st.type]?.plural ?? def(st.type).name, gate });
  return { ...r, storm: { ...st, gate }, title: t('Durchbruch: Sturm am {gate}', { gate }), text: `${head} ${r.text}` };
}

/**
 * QA 09.12. (Polarnacht W25): a boss fell near the gate and its brood broke through – the window names the boss and
 * the heavy-hit tiers instead of „zu wenig Bolzen“ (the hard line had the same supply and held). r: causeReport.
 */
function broodReport(state, r) {
  const prev = ensureStats(state).history.findLast((e) => e.wave < state.wave);
  const lost = (prev?.lives ?? state.lives) - Math.max(0, state.lives);
  const b = broodCause(state, lost);
  if (!b) return r;
  const boss = CONFIG.enemies[b.boss].name;
  const cause = t('Der {boss} fiel nah am Tor. Seine {n} {enemies} kosteten {lives} ♥.', { boss, n: b.n, enemies: CONFIG.enemies[b.brood]?.plural ?? def(b.brood).name, lives: b.lives });
  const act = broodAct(b);
  const { fix, head, ...rest } = r;
  return { ...rest, reason: 'brood', icon: b.boss, brood: b, title: t('Durchbruch: {boss} fiel zu spät', { boss }), text: `${cause} ${act}`, cause, act };
}

function causeReport(state, needs = null, prefer = null) {
  const map = getMap(state.mapId);
  const er = brokenExit(state, map);
  const gate = gateSpot(map, er);
  const towers = state.buildings.filter((b) => def(b.type).tower);
  // QA 2026-12-02: count the towers that stood empty during the lost wave, not only at the moment of the defeat.
  const dried = dryInWave(state);
  // QA 2026-12-02 (Messingküste): in a long wave a tower without ammo at the defeat counts only when it stood
  // empty for dryMinSeconds (the wave report has the seconds); out of the network always counts.
  const shortWave = dryMinSeconds(state) <= CONFIG.stats.drySeconds;
  const empty = towers.filter((b) => b.status === 'offline' || dried.has(b.id) || (shortWave && b.status === 'noAmmo')).map((b) => b.id);
  const cov = pathCoverage(state);
  const closest = (list) => list.reduce((best, g) => (!best || g.end < best.end ? g : best), null);
  const gap = closest(cov.gaps.filter((g) => exitRoute(map, g.route) === er)) ?? closest(cov.gaps);
  const supply = lastSupply(state);
  const base = { gate: { x: gate.x, y: gate.y, dx: gate.dx, dy: gate.dy, route: er }, empty, gap, cover: Math.round(cov.share * 100), inReach: cov.inReach, supply: Math.round(supply * 100) };
  if (!towers.length) {
    return { ...base, reason: 'none', title: t('Durchbruch: kein Turm'), text: t('Kein Turm stand am Pfad. Baue Armbrüste direkt am Pfad.') };
  }
  // QA 2026-12-02: no tower stood empty → the supply is not the reason, even with a low ready share.
  // QA 2026-12-06 (Frostsee): dry flak against flyers blames the supply too, even with full crossbows.
  const airEmpty = airDry(state, dried);
  const armor = armorCause(state); // QA 08.12.: hits that bounce off are the cause before empty towers
  const supplyCase = !armor && ammoIsCause(supply, empty.length, towers.length);
  if (supplyCase || airEmpty.length) {
    if (!supplyCase) base.empty = airEmpty; // the map marks the dry flak
    // QA 2026-11-30: name the one missing building and the one action (icon = that building).
    // QA-SOFORT 14.12. (Eisgang W26: preview „Flak leer – Flakwerk bekommt zu wenig Eisen“, defeat „Bolzen fehlen“): the
    // good the last preview of this wave named leads, when towers of that good stood empty in the lost wave, too.
    const list = supplyCase ? empty : airEmpty;
    const named = prefer ? list.filter((id) => def(state.buildings.find((b) => b.id === id)?.type)?.tower?.ammo === prefer) : [];
    const g = steerFirstGap(state, named.length ? named : list);
    const goodName = g ? CONFIG.goods[g.good]?.name ?? g.good : '';
    const good = low(goodName); // English: the good in lower case inside the sentence
    const towersName = g ? B.plural[g.tower] ?? def(g.tower).name : '';
    // QA 2026-12-01: name the missing link of the whole chain (Werkstatt without Sägewerk → „Holz fehlt“).
    const link = g ? missingLink(state, g.good) : null;
    const adv = linkAdvice(link);
    if (link && !link.offline) {
      const why = link.good === g.good ? '' : t(', denn {lack}', { lack: low(adv.lack) });
      return {
        ...base, reason: 'ammo', icon: link.maker, title: t('Durchbruch: {what}', { what: low(adv.lack) }),
        text: t('{none} Deine {towers} hatten keine {good}{why}. {build}', { none: adv.none, towers: towersName, good, why, build: adv.build }),
      };
    }
    if (link?.offline) {
      return {
        ...base, reason: 'ammo', icon: link.maker, title: t('Durchbruch: {what}', { what: low(adv.lack) }),
        text: t('Deine {towers} hatten keine {good}. {text}', { towers: towersName, good, text: adv.text }),
      };
    }
    const dryN = supplyCase ? empty.length : airEmpty.length;
    const dryOf = supplyCase ? towers.length : state.buildings.filter((b) => def(b.type).tower?.air).length;
    const dryVals = { n: dryN, of: dryOf, wave: state.wave };
    // QA 2026-12-06 (Frostsee): the chain stands, but another factory takes the shared good first → ★ Vorrang.
    const st = g ? steerStarve(state, g.good) : null;
    if (st) {
      // v0.256: count and mark only the towers the sentence names („3 von 3 Flak“, not every empty tower as Flak)
      const named = towers.filter((b) => b.type === g.tower);
      const dry = named.filter((b) => (supplyCase ? empty : airEmpty).includes(b.id)).map((b) => b.id);
      const head = t('{n} von {of} {towers} waren in Welle {wave} leer.', { n: dry.length, of: named.length, wave: state.wave, towers: towersName });
      const txt = steerText(state, st, head, !!def(g.tower).tower?.air);
      return { ...base, empty: dry, reason: 'ammo', icon: st.maker, steer: st, ...txt };
    }
    // QA 2026-12-02 (Kohlental W7): the same measured step as the wave report and the preview (fixAdvice),
    // one action instead of „Werkstätten oder ein Depot“. The chain makes enough → the way is too long.
    const bal = g ? ammoBalance(state, g.tower, needs) : null;
    const fix = bal && bal.need > bal.made ? fixAdvice(state, g.good, bal.made, bal.need) : null;
    const head = state.wave > 0 ? t('{n} von {of} Türmen waren in Welle {wave} zeitweise leer.', dryVals)
      : t('{n} von {of} Türmen waren zeitweise leer.', dryVals);
    if (fix) {
      return {
        // Clean-Pass (QA 2026-12-03): the title names the good – the text gives only the step.
        ...base, reason: 'ammo', good: g.good, icon: fix.types[0], title: lackTitle(g.good), text: `${head} ${fixStep(fix.text, goodName)}`,
        fix: { types: fix.types, counts: fix.counts, cost: fix.cost }, head,
      };
    }
    return {
      ...base, reason: 'ammo', good: g?.good ?? null, icon: 'depot', title: lackTitle(g?.good),
      text: `${head} ${t('Dein Nachschub kam zu langsam an.')} ${B.slowFix}`,
      // QA 2026-12-03: netplan.breachStep replaces the general step with the one of the warning (dryStep).
      slow: { tower: g?.tower ?? null, head },
    };
  }
  // QA 2026-12-01: at the tower limit of the challenge the advice never asks for more towers.
  const capped = towerRoom(state) === 0;
  // QA 2026-12-02: unused gold is part of the reason ("628 Gold nicht genutzt").
  const gold = spareGold(state);
  const spare = gold >= B.idleGold ? `${t('Du hattest noch {n} Gold übrig.', { n: int(gold) })} ` : '';
  if (cov.inReach < B.coverLowSeconds) {
    // QA 2026-12-02: the red stretch outside the network – the step that works now is a depot first.
    const share = gap ? gapNetShare(state, gap) : 1;
    const offNet = share < B.netShare;
    const depotFull = offNet && !!buildLimit(state, 'depot')?.full;
    const act = offNet
      ? (capped ? t('Die Grenze der Herausforderung ist erreicht: Reiße einen Turm abseits ab. Baue ein Depot zur roten Strecke und den Turm dort neu.')
        : depotFull ? t('Die Depot-Grenze ist erreicht: Reiße ein Depot abseits ab, baue es zur roten Strecke, dann Türme dort.')
          : t('Baue zuerst ein Depot zur roten Strecke, dann Türme dort.'))
      : (capped ? t('Die Grenze der Herausforderung ist erreicht: Reiße einen Turm abseits ab und baue ihn dort neu.') : t('Baue dort Türme.'));
    // Clean-Pass (QA 2026-12-03): cause and act stay apart – mergeIdle (stats.js) joins them with the free gold.
    const sec = { s: fmtSeconds(cov.inReach) };
    const cause = !offNet ? t('Ein Gegner war nur {s} in Reichweite deiner Türme. Auf der roten Strecke schießt kein Turm.', sec)
      : share > 0 ? t('Ein Gegner war nur {s} in Reichweite deiner Türme. Auf der roten Strecke schießt kein Turm, und sie liegt größtenteils außerhalb des Netzes.', sec)
        : t('Ein Gegner war nur {s} in Reichweite deiner Türme. Auf der roten Strecke schießt kein Turm, und sie liegt außerhalb des Netzes.', sec);
    return {
      ...base, reason: 'range', offNet, title: t('Durchbruch: zu wenig Reichweite'),
      text: `${cause} ${spare}${act}`, cause, act, fixed: capped || depotFull,
    };
  }
  if (armor) {
    const towersName = B.plural[armor.type] ?? def(armor.type).name;
    const cause = t('Die Panzerung schluckte {p} % des Schadens deiner {towers}.', { p: Math.round(armor.share * 100), towers: towersName });
    const act = armor.up ? t('Baue „{up}“ an deinen {towers} oder Türme mit schweren Treffern.', { up: armor.up, towers: CONFIG.front.dative[armor.type] ?? towersName })
      : t('Baue Türme mit schweren Treffern.');
    // QA-SOFORT 16.12. (Polarnacht W16): the free gold must not turn into „Baue 6 Armbrüste“ (idleStep) – more bolts
    // bounce off, too. The armour step stays; the gold joins it („– du hattest 783 Gold übrig“).
    return { ...base, reason: 'power', armor, title: t('Durchbruch: {what}', { what: low(armorWord(armor)) }), text: `${cause} ${spare}${act}`, cause, act, fixed: true };
  }
  // QA-SOFORT 15.12. (Gletscher W20): flyers cost most lives – the window names them and their counter, like the
  // preview (forecast airCause) and the leak line, not „Türme zu schwach · Baue 6 Armbrüste“.
  const air = airCause(null, state, startLives(state) - Math.max(0, state.lives));
  if (air) return { ...base, ...airReport(state, air, spare), fixed: true };
  const cause = t('Deine Türme hatten Munition und erreichen den Pfad. Die Gegner hielten aber zu viel aus.');
  const act = capped ? t('Die Grenze der Herausforderung ist erreicht: Baue deine Türme aus.') : t('Baue Türme aus oder baue mehr Türme.');
  return { ...base, reason: 'power', title: t('Durchbruch: Türme zu schwach'), text: `${cause} ${spare}${act}`, cause, act, fixed: capped };
}

/** A tower record can shoot this enemy (flak: air only, mortar: ground only). */
const canHit = (r, air) => (air ? !r.ground : !r.air);

/** Like covered(), but only towers that can shoot an enemy of this kind (air or ground). */
function coveredFor(list, x, y, air) {
  for (const t of list) {
    if (!canHit(t, air)) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d <= t.r + 1e-9 && d >= t.min) return true;
  }
  return false;
}

/**
 * QA 07.12. (Frostsee W15): the last point (distance along the route) where an armed tower that can shoot this kind
 * reaches the path, or -1. An enemy behind it reaches the gate unopposed; an enemy before it meets a second row.
 */
function lastArmedOnRoute(map, route, armed, air) {
  const len = routeLen(map, route);
  const step = CONFIG.front.aheadStep;
  const p = { x: 0, y: 0 };
  for (let d = len; d >= 0; d -= step) {
    pointOnPath(map, d, p, route);
    if (coveredFor(armed, p.x, p.y, air)) return d;
  }
  return -1;
}

/**
 * SL-025 (Checkliste 6): the front breaks during a wave. An enemy "slips through" when a tower without ammo
 * (or out of the network) reaches it and no armed tower does. Returns null or
 * { enemies: n, towers: [ids of those dry towers], type: tower type with the most of them, offline: all of them
 * are out of the network, x, y, route, held, passed }
 * – x, y (tiles) and route of the slipping enemy closest to its gate.
 * QA 07.12. (Frostsee W15, „Front bricht: 9 durch“ at 17 of 17 ♥): held = an armed tower further down the route
 * reaches every slipping enemy (a second row) – no life is at stake yet, the banner is yellow. Then enemies = all
 * slipping enemies; else enemies = only those no armed tower meets before the gate (the red count). passed = all
 * slipping enemies. Pure, reads the state only.
 */
export function frontBreak(state) {
  if (state.phase !== 'wave' || !state.enemies.length) return null;
  const armed = [];
  const dry = [];
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    const r = { id: b.id, type: b.type, x: c.x, y: c.y, r: towerRange(state, b, t), min: t.minRange ?? 0, off: b.status === 'offline',
      ground: !!t.ground, air: !!t.air };
    (b.status === 'noAmmo' || b.status === 'offline' ? dry : armed).push(r);
  }
  if (!dry.length) return null;
  const map = getMap(state.mapId);
  const hit = new Map(); // dry tower id -> type
  const ahead = new Map(); // `${route}|${air}` -> last armed point on that route
  let n = 0;
  let open = 0; // slipping enemies no armed tower meets before the gate
  let onNet = false; // at least one of them is in the network (only ammo is missing)
  let lead = null;
  let leadOpen = null;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const air = isAir(e);
    if (coveredFor(armed, e.x, e.y, air)) continue;
    let seen = false;
    for (const t of dry) {
      if (!canHit(t, air)) continue;
      const d = Math.hypot(t.x - e.x, t.y - e.y);
      if (d > t.r + 1e-9 || d < t.min) continue;
      hit.set(t.id, t.type);
      if (!t.off) onNet = true;
      seen = true;
    }
    if (!seen) continue;
    n++;
    const route = e.route ?? 0;
    const key = `${route}|${air}`;
    if (!ahead.has(key)) ahead.set(key, lastArmedOnRoute(map, route, armed, air));
    const rest = routeLen(map, route) - e.pos;
    const spot = { rest, x: e.x, y: e.y, route };
    if (!lead || rest < lead.rest) lead = spot;
    if (ahead.get(key) > e.pos) continue; // a second row waits on its way
    open++;
    if (!leadOpen || rest < leadOpen.rest) leadOpen = spot;
  }
  if (n < CONFIG.front.minEnemies) return null;
  const count = {};
  for (const type of hit.values()) count[type] = (count[type] ?? 0) + 1;
  const type = Object.keys(count).reduce((a, b) => (count[b] > count[a] ? b : a));
  const held = open === 0;
  const at = held ? lead : leadOpen;
  return { enemies: held ? n : open, passed: n, held, towers: [...hit.keys()], type, offline: !onNet, x: at.x, y: at.y, route: at.route };
}

/**
 * QA-SOFORT 15.12. (Gletscher W20): air enemies cost at least B.airShare of the lost lives (s.stats.livesBy since
 * `before`, null = the whole match). { type (the air enemy with the most lives), lives, of } or null.
 */
export function airCause(before, s, lost) {
  if (!(lost > 0)) return null;
  let lives = 0;
  let top = null;
  for (const type of Object.keys(CONFIG.enemies)) {
    if (!CONFIG.enemies[type].air) continue;
    const n = (s.stats?.livesBy?.[type] ?? 0) - (before?.stats?.livesBy?.[type] ?? 0);
    if (n <= 0) continue;
    lives += n;
    if (!top || n > top.n) top = { type, n };
  }
  if (!top || lives < B.airShare * lost) return null;
  // QA-Spaß 16.12. (Kohlental W11): the mean HP the air enemies had at the gate and the mean damage each one took
  // (a fallen one took all) – „Flieger kommen mit 47 von 68 HP an“, „Luftschutz 1 von 3“ (supplypreview.js airGuardLine)
  const a = s.stats?.airArrive;
  const b = before?.stats?.airArrive;
  const d = (k) => (a?.[k] ?? 0) - (b?.[k] ?? 0);
  const arrive = d('at') > 0 && d('n') > 0 ? { hp: Math.round(d('hp') / d('at')), max: Math.round(d('max') / d('n')), took: (d('max') - d('hp')) / d('n') } : null;
  return { type: top.type, lives, of: lost, arrive };
}

/** „Flieger brechen durch“ – the folded verdict of the preview (airCause). */
export function airName(air) {
  return t('{enemies} brechen durch', { enemies: CONFIG.enemies[air.type].plural ?? CONFIG.enemies[air.type].name });
}

/** „Flieger brechen durch · baue Flak“ – the cause line of the open preview. */
export function airWord(state, air) {
  return `${airName(air)} · ${counterShort(state, air.type)}`;
}

/** The defeat window for airCause: title, cause, act (the counter of the map). */
function airReport(state, air, spare = '') {
  const enemies = CONFIG.enemies[air.type].plural ?? CONFIG.enemies[air.type].name;
  const cause = t('{enemies} kosteten {n} von {of} verlorenen ♥.', { enemies, n: air.lives, of: air.of });
  const act = counterTip(state, air.type);
  return { reason: 'air', air, icon: counterTower(state, air.type) ?? air.type, title: t('Durchbruch: {enemies} · {fix}', { enemies, fix: counterShort(state, air.type) }), text: `${cause} ${spare}${act}`, cause, act };
}
