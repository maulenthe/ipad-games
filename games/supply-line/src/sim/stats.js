// Match statistics (SL-011): recorded during the simulation, summarised for the end screen.
// Pure and deterministic like the rest of src/sim – the UI only reads summarize().
import { CONFIG } from '../config.js';
import { def } from './network.js';
import { towerAccess, checkResearch } from './tech.js';
import { level, startLives } from './difficulty.js';
import { crossbowRoom, towerRoom } from './challenge.js';
import { towersLinkAdvice, fixPart } from './supply.js';
import { t, low, LANG, int } from '../i18n.js';
import { airOf } from './map.js';
import { waveCount } from './waves.js'; // circular with waves.js, used only at call time

/**
 * Counter advice for enemy `type` that names only towers of this map (QA 2026-12-01).
 * First option with every needed tower buildable; a single tower that needs research gives its research text.
 */
export function counterTip(state, type) {
  return counterPick(state, type, false);
}

/** Clean-Pass 2026-12-03 (QA): the same advice in a few words for the preview line of a new enemy type. */
export function counterShort(state, type) {
  return counterPick(state, type, true);
}

/** QA 15.12. (Endfenster Gletscher W20): the first tower the counter advice names (its icon), or null. */
export function counterTower(state, type) {
  return counterOption(state, type).o?.needs?.[0] ?? null;
}

/** The counter option the advice uses: { o, research } – o null for the fallback „more towers“. */
function counterOption(state, type) {
  for (const o of CONFIG.stats.counters[type] ?? CONFIG.stats.counters.runner) {
    // `airway`: only on an air route where no flak can be built (Kohlental, QA-Spaß 16.12.)
    if (o.airway && (!state.mapId || !airOf(state) || CONFIG.buildings.flak.maps.includes(state.mapId))) continue;
    const access = (o.needs ?? []).map((t) => towerAccess(state, t));
    if (access.every((a) => a === 'have')) return { o, research: false };
    if (o.research && access.every((a) => a !== 'none')) return { o, research: true };
  }
  return { o: null, research: false };
}

function counterPick(state, type, short) {
  // QA 2026-12-01: at the tower limit of the challenge the advice asks only for upgrades (or tower settings).
  const capped = towerRoom(state) === 0;
  const cap = (o) => (short ? o?.cappedShort ?? CONFIG.stats.cappedShort : o?.capped ?? CONFIG.stats.capped);
  const { o, research } = counterOption(state, type);
  if (capped) return cap(o);
  const base = o ?? CONFIG.stats.counters.runner[0];
  if (research) return short ? o.researchShort : o.research;
  return short ? base.short : base.text;
}

/** Fresh statistics block for a new match (state.stats). */
export function newStats() {
  return {
    kills: 0, leaked: 0, shots: 0, delivered: 0, built: 0, earlyGold: 0,
    killsBy: {}, // tower type -> kills
    dealtBy: {}, // QA-Spaß 13.12. (Brand-Schild): tower type -> damage over the match (the end screen share)
    livesBy: {}, // enemy type -> lives it cost (SL-018: tip after a defeat)
    best: null, // { id, type, kills, ups } – the tower with the most kills
    earned: 0, // gold from kills, wave bonus and early calls
    spent: { industry: 0, towers: 0, network: 0 },
    made: {}, // good -> units produced
    fpMade: 0,
    towerTime: 0, // sum over towers of seconds alive during waves ...
    readyTime: 0, // ... of which they had ammo and were in the network
    history: [], // per finished (or lost) wave: { wave, lives, gold, leaked, time, earned, delivered, kills, towerTime, readyTime, top }
    waveKills: {}, // tower id -> kills in the running wave (SL-024: best tower of the wave)
    waveDry: {}, // tower id -> seconds without ammo or network in the running wave (Engpass: which tower)
    waveBrood: {}, // QA 09.12.: boss type -> lives its brood cost in the running wave
    waveArmor: {}, // QA 08.12.: tower type -> [damage on armoured enemies before armour, damage armour took] in the running wave
    etch: { foes: 0, dmg: 0, kills: 0 }, // probe „Säure frisst Panzer“: etched armour, extra damage of other towers, falls
    waveDealt: {}, // QA-Spaß 13.12. („Zeig, was der Brand tut“): tower id -> damage in the running wave
    waveFire: {}, // ... tower id -> most enemies burning from it at the same time in the running wave
    lastDealt: {}, // ... tower id -> damage in the last finished wave (every tower standing at its end, 0 included)
  };
}

/** Fills in missing fields (save migration and old test states). */
export function ensureStats(state) {
  const fresh = newStats();
  state.stats ??= fresh;
  for (const [k, v] of Object.entries(fresh)) state.stats[k] ??= v;
  return state.stats;
}

/** Spending bucket of a building type: industry, towers or network (depots, lab, HQ). */
export function bucketOf(type) {
  return CONFIG.stats.buckets[def(type).category] ?? 'network';
}

export function recordSpend(state, type, amount) {
  const s = state.stats;
  const k = bucketOf(type);
  s.spent[k] = (s.spent[k] ?? 0) + amount;
}

export function recordEarn(state, amount) {
  state.stats.earned += amount;
}

/** A tower (src may be null, e.g. a burn from a demolished tower) killed an enemy. */
export function recordKill(state, src) {
  const s = state.stats;
  s.kills += 1;
  if (!src) return;
  s.waveKills[src.id] = (s.waveKills[src.id] ?? 0) + 1;
  src.kills = (src.kills ?? 0) + 1;
  s.killsBy[src.type] = (s.killsBy[src.type] ?? 0) + 1;
  if (!s.best || src.kills > s.best.kills || s.best.id === src.id) {
    const ups = src.ups ?? [0, 0];
    if (s.best && s.best.id === src.id) { s.best.kills = src.kills; s.best.ups[0] = ups[0]; s.best.ups[1] = ups[1]; }
    else s.best = { id: src.id, type: src.type, kills: src.kills, ups: [ups[0], ups[1]] };
  }
}

/**
 * Probe „Feuer am Osttor“, Stufe 2 (QA-Spaß 13.12.: „Der Moment fehlt“): a boss brood that a burning tower killed.
 * stats.broodBurn { n, lives } counts the match (lives: what the brood would have cost at the gate), src.broodBurn the
 * tower. Optional fields (absent = 0), so old saves need no migration.
 */
export function recordBroodBurn(state, src, e) {
  const b = (state.stats.broodBurn ??= { n: 0, lives: 0 });
  b.n += 1;
  b.lives += CONFIG.enemies[e.type]?.leak ?? 1;
  src.broodBurn = (src.broodBurn ?? 0) + 1;
}

/** QA-Spaß 13.12.: damage `dmg` of tower src in the running wave (src.dealt counts the whole match). */
export function recordDealt(state, src, dmg) {
  const w = (state.stats.waveDealt ??= {});
  w[src.id] = (w[src.id] ?? 0) + dmg;
  const by = (state.stats.dealtBy ??= {});
  by[src.type] = (by[src.type] ?? 0) + dmg;
}

const burning = new Map(); // reused: tower id -> enemies burning from it this tick
/** QA-Spaß 13.12.: the peak of enemies burning at once per tower in the running wave (once per enemy step). */
export function recordFire(state) {
  burning.clear();
  for (const e of state.enemies) if (e.burnT > 0 && e.hp > 0) burning.set(e.burnSrc, (burning.get(e.burnSrc) ?? 0) + 1);
  if (!burning.size) return;
  const w = (state.stats.waveFire ??= {});
  for (const [id, n] of burning) if (n > (w[id] ?? 0)) w[id] = n;
}

/**
 * QA-Spaß 13.12. (Vorposten, „den Flammenwerfer bemerke ich nicht“): the fire of the wave – the tower with the most
 * enemies burning at once (ties: more damage), { id, foes, dmg }, or null below CONFIG.stats.fireMin enemies.
 */
export function waveFireOf(state) {
  const s = state.stats;
  let best = null;
  for (const [id, foes] of Object.entries(s.waveFire ?? {})) {
    const dmg = Math.round(s.waveDealt?.[id] ?? 0);
    if (foes < CONFIG.stats.fireMin || !state.buildings.some((b) => b.id === Number(id))) continue;
    if (!best || foes > best.foes || (foes === best.foes && dmg > best.dmg)) best = { id: Number(id), foes, dmg };
  }
  return best;
}

/**
 * QA-Spaß 13.12.: damage per gold in the last wave by tower type (towers standing at its end): { type: n } (0.1 steps).
 * Gold = everything invested in them (build and upgrades); kit towers (0 gold) do not count.
 */
export function dealtPerGold(state) {
  const last = state.stats?.lastDealt ?? {};
  const dmg = {}, gold = {};
  for (const b of state.buildings) {
    if (!(b.id in last) || !(b.invested > 0)) continue;
    dmg[b.type] = (dmg[b.type] ?? 0) + last[b.id];
    gold[b.type] = (gold[b.type] ?? 0) + b.invested;
  }
  const out = {};
  for (const k of Object.keys(gold)) out[k] = Math.round((dmg[k] / gold[k]) * 10) / 10;
  return out;
}

/**
 * QA-Spaß 13.12. (Brand-Schild 6/10, „Lob statt Rat“): how far the fire tower led per gold in this wave – fire.vs = the best
 * other tower type, fire.lead = own / other per gold (0.1 steps). Both stay unset when there is nothing to compare.
 * QA-Spaß 13.12. (6/10, „vergleicht gegen leere Armbrüste“): fire.vsDry = % of the wave the vs towers stood without ammo
 * or network (dry = waveDry of the wave, secs = wave length), set from CONFIG.stats.fireTag.dry – then supply is the cause.
 */
function fireLead(state, fire, dry, secs) {
  const per = dealtPerGold(state);
  const type = state.buildings.find((b) => b.id === fire.id)?.type;
  const other = Object.keys(per).filter((k) => k !== type).sort((x, y) => per[y] - per[x])[0];
  if (!(type in per) || !other || !(per[other] > 0)) return;
  fire.vs = other;
  fire.lead = Math.round((per[type] / per[other]) * 10) / 10;
  const vs = state.buildings.filter((b) => b.type === other);
  const off = vs.reduce((n, b) => n + (dry?.[b.id] ?? 0), 0) / (vs.length * secs);
  if (secs > 0 && off >= CONFIG.stats.fireTag.dry) fire.vsDry = Math.min(100, Math.round(100 * off));
}

/** An enemy of this type reached the end of the path and cost `lives` lives. */
export function recordLeak(state, type, lives, brood = null) {
  if (lives <= 0) return;
  const by = (state.stats.livesBy ??= {});
  by[type] = (by[type] ?? 0) + lives;
  // QA 09.12. (Polarnacht W25): lives of the brood a boss released when it fell, by boss type, in the running wave
  if (brood) { const w = (state.stats.waveBrood ??= {}); w[brood] = (w[brood] ?? 0) + lives; }
}

/**
 * QA-Spaß 16.12. (Kohlental W11: „Ich weiß nicht, ob ich 2 oder 5 Armbrüste brauche“): air enemy `e` came (leaked
 * false: n, max HP) or reached the gate (at, HP left). breach.js airCause turns it into „kommen mit 47 von 68 HP an“.
 */
export function recordAir(state, e, leaked) {
  if (!CONFIG.enemies[e.type].air) return;
  const a = (state.stats.airArrive ??= { n: 0, max: 0, at: 0, hp: 0 });
  if (leaked) { a.at++; a.hp += Math.max(0, e.hp); } else { a.n++; a.max += e.maxHp; }
}

/** The enemy type that cost the most lives: { type, name, lives } or null. Ties: config order. */
export function topLeak(stats) {
  let best = null;
  for (const type of Object.keys(CONFIG.enemies)) {
    const n = stats.livesBy?.[type] ?? 0;
    if (n > 0 && (!best || n > best.lives)) best = { type, name: CONFIG.enemies[type].name, lives: n };
  }
  return best;
}

export function recordMade(state, good, n) {
  state.stats.made[good] = (state.stats.made[good] ?? 0) + n;
}

/**
 * Bottleneck line of the wave report (Spielgefühl, QA 2026-12-01): one tower – „Eine Armbrust stand 14 s ohne Bolzen“;
 * several – „14 von 17 Türmen standen ohne Bolzen (längste Zeit 100 s)“. dry from recordWave (old entries: one tower).
 */
export function dryText(dry) {
  if (!dry) return '';
  const d = def(dry.type);
  if (!d?.tower) return '';
  if (!(dry.count > 1)) return t('{who} stand {n} s ohne {good}', { who: CONFIG.dryWarning.one[dry.type] ?? d.name, n: dry.secs, good: low(CONFIG.goods[d.tower.ammo].name) });
  const what = dry.ammo ? low(CONFIG.goods[dry.ammo].name) : t('Munition');
  const who = dry.count >= dry.towers ? t('Alle {n} Türme', { n: dry.count }) : t('{n} von {total} Türmen', { n: dry.count, total: dry.towers });
  return t('{who} standen ohne {what} (längste Zeit {n} s)', { who, what, n: dry.secs });
}

/**
 * Supply line of the wave preview (QA 2026-12-01: "the preview warns about the supply, too"): how the ammo held in the
 * last finished wave. null before the first wave. { ok: true, wave } – no tower stood empty; else
 * { ok: false, wave, count, towers, ammo } – count of towers stood empty (ammo: their shared good or null).
 */
export function supplyCheck(state) {
  const h = state.stats?.history;
  const e = h?.length ? h[h.length - 1] : null;
  if (!e || !(e.wave > 0)) return null;
  const dry = e.dry;
  if (!dry) return { ok: true, wave: e.wave };
  const count = dry.count ?? 1;
  // QA 2026-12-01: how bad was it? lost = share of the towers' fire time without ammo in this wave (%, at least 1),
  // null for old entries without times. level: 'low' (red) from preview.supplyLowShare, else 'fair' (orange).
  const p = h.length > 1 ? h[h.length - 2] : null;
  const tt = (e.towerTime ?? 0) - (p?.towerTime ?? 0);
  const rt = (e.readyTime ?? 0) - (p?.readyTime ?? 0);
  const lost = e.towerTime !== undefined && tt > 0 ? Math.max(1, Math.round(100 * (1 - rt / tt))) : null;
  const level = lost !== null && lost < CONFIG.preview.supplyLowShare ? 'fair' : 'low';
  return {
    ok: false, wave: e.wave, count, towers: Math.max(count, dry.towers ?? count), ammo: dry.count > 1 ? dry.ammo ?? null : def(dry.type)?.tower?.ammo ?? null,
    lost, level, id: dry.id,
    // Towers that stood empty, longest first (old entries: only the longest one).
    list: Array.isArray(dry.list) ? dry.list : [{ id: dry.id, secs: dry.secs }],
  };
}

/**
 * Text of supplyCheck for the preview: „Welle 6: Türme 21 % der Zeit ohne Bolzen“ / „Nachschub reicht in Welle 6“.
 * Old entries without times: „Bolzen: 4 von 5 Türmen leer in Welle 6“.
 */
export function supplyLine(check) {
  if (!check) return '';
  if (check.ok) return t('Munition reicht in Welle {n}', { n: check.wave });
  const what = check.ammo ? CONFIG.goods[check.ammo].name : t('Munition');
  if (check.lost != null) return t('Welle {n}: Türme {lost} % der Zeit ohne {what}', { n: check.wave, lost: check.lost, what: low(what) });
  const who = check.towers <= 1 ? t('1 Turm') : check.count >= check.towers ? t('alle {n} Türme', { n: check.count }) : t('{n} von {m} Türmen', { n: check.count, m: check.towers });
  return t('{what}: {who} leer in Welle {n}', { what, who, n: check.wave });
}

/** QA 08.12. (Vorposten W12): one hit of tower type `type` – `full` damage before armour, `dealt` after it. */
export function recordArmor(state, type, full, dealt) {
  const a = ((state.stats.waveArmor ??= {})[type] ??= [0, 0]);
  a[0] += full;
  a[1] += Math.max(0, full - dealt);
}

/**
 * Share of the damage armour took in a wave (waveArmor): { share, type } – type = the tower type that lost the most
 * to armour – or null without any loss.
 */
export function armorCut(byType) {
  let full = 0;
  let cut = 0;
  let type = null;
  for (const [k, [f, c]] of Object.entries(byType ?? {})) {
    full += f;
    cut += c;
    if (c > 0 && (!type || c > byType[type][1])) type = k;
  }
  return type && full > 0 ? { share: Math.round((cut / full) * 100) / 100, type } : null;
}

/** Called once per finished wave (and once when the match is lost). */
export function recordWave(state) {
  const s = state.stats;
  const last = s.history[s.history.length - 1];
  if (last && last.wave === state.wave) return; // never twice for the same wave
  // Best tower of this wave (most kills; ties: lower id).
  let top = null;
  for (const [id, kills] of Object.entries(s.waveKills ?? {})) {
    const b = state.buildings.find((x) => x.id === Number(id));
    if (b && (!top || kills > top.kills)) top = { type: b.type, kills };
  }
  s.waveKills = {};
  // Spielgefühl: the tower that stood empty longest in this wave (ties: lower id) – the report shows it.
  // QA 2026-12-01: count – how many towers stood empty, of towers – all towers; ammo – their shared ammo (else null).
  let dry = null;
  let count = 0;
  const waveDry = s.waveDry ?? {};
  const ammo = new Set();
  const list = []; // Spielgefühl (v0.65.0): every tower that stood empty, so the preview can show them on the map
  for (const [id, secs] of Object.entries(s.waveDry ?? {})) {
    const b = state.buildings.find((x) => x.id === Number(id));
    if (!b || secs < CONFIG.stats.drySeconds) continue;
    count++;
    list.push({ id: b.id, secs: Math.round(secs) });
    ammo.add(def(b.type)?.tower?.ammo ?? null);
    if (!dry || secs > dry.secs) dry = { id: b.id, type: b.type, secs: Math.round(secs) };
  }
  if (dry) {
    dry.count = count;
    dry.towers = state.buildings.filter((b) => def(b.type)?.tower).length;
    dry.ammo = ammo.size === 1 ? [...ammo][0] : null;
    dry.list = list.sort((a, b) => b.secs - a.secs || a.id - b.id);
  }
  s.waveDry = {};
  const armor = armorCut(s.waveArmor);
  s.waveArmor = {};
  const brood = Object.keys(s.waveBrood ?? {}).length ? s.waveBrood : null;
  s.waveBrood = {};
  const fire = waveFireOf(state);
  s.lastDealt = {};
  for (const b of state.buildings) if (def(b.type)?.tower) s.lastDealt[b.id] = Math.round(s.waveDealt?.[b.id] ?? 0);
  const towers = state.buildings.filter((b) => def(b.type)?.tower).length;
  if (fire) fireLead(state, fire, waveDry, towers ? (s.towerTime - (last?.towerTime ?? 0)) / towers : 0);
  s.waveDealt = {};
  s.waveFire = {};
  s.history.push({
    wave: state.wave, lives: state.lives, gold: state.gold, leaked: s.leaked, time: Math.round(state.time),
    earned: s.earned, delivered: s.delivered, kills: s.kills, towerTime: s.towerTime, readyTime: s.readyTime, top, dry,
    ...(armor ? { armor } : {}),
    ...(brood ? { brood } : {}),
    ...(fire ? { fire } : {}),
  });
}

/**
 * Wave report (SL-024, Info-Pass Punkt 5): what the last finished wave brought, from the difference of two history
 * entries. Old history entries without the new fields count as 0. Returns null before the first wave.
 * series: gold earned and lives lost per wave so far (for the small bar chart).
 */
export function waveReport(state) {
  const h = ensureStats(state).history;
  if (!h.length) return null;
  const series = h.map((e, i) => {
    const p = i > 0 ? h[i - 1] : null;
    return {
      wave: e.wave,
      earned: Math.max(0, (e.earned ?? 0) - (p?.earned ?? 0)),
      lost: Math.max(0, (p ? p.lives : startLives(state)) - e.lives),
    };
  });
  const e = h[h.length - 1];
  const p = h.length > 1 ? h[h.length - 2] : null;
  const towerTime = (e.towerTime ?? 0) - (p?.towerTime ?? 0);
  const readyTime = (e.readyTime ?? 0) - (p?.readyTime ?? 0);
  const supply = towerTime > 0 ? pct(readyTime, towerTime) : 100;
  const last = series[series.length - 1];
  // Spielgefühl: waves in a row without a lost life (the report head counts the streak).
  let clean = 0;
  for (let i = series.length - 1; i >= 0 && series[i].lost === 0; i--) clean++;
  return {
    wave: e.wave, earned: last.earned, lost: last.lost, lives: e.lives, clean,
    delivered: Math.max(0, (e.delivered ?? 0) - (p?.delivered ?? 0)),
    kills: Math.max(0, (e.kills ?? 0) - (p?.kills ?? 0)),
    supply, short: supply < CONFIG.stats.readyWarn * 100, top: e.top ?? null, dry: e.dry ?? null, series,
    idle: last.lost ? idleGold(e.gold ?? 0, e.lives, startLives(state), crossbowRoom(state)) : null,
  };
}

/**
 * Clean-Pass 2026-12-03 (QA Kupferschlucht W8): after a wave the report stays folded. The chip shows its head line;
 * a tap opens the numbers. tone: 'bad' (lives lost), 'good' (streak of clean waves) or ''.
 */
export function reportHead(m) {
  if (m.lost) return { text: t('Welle {n} überstanden · −{lost} ♥', { n: m.wave, lost: m.lost }), tone: 'bad' };
  if (m.clean >= CONFIG.stats.cleanStreak) return { text: `${t('Welle {n} geschafft', { n: m.wave })} · ${t('✓ {n} ohne Verlust', { n: m.clean })}`, tone: 'good' };
  return { text: t('Welle {n} geschafft', { n: m.wave }), tone: '' };
}

/**
 * QA 14.12. (Salzküste W24): the gold the player could still spend before the lost wave – the gold at the call (sim/waves.js
 * stats.callGold), not the loot of the wave that broke through. In the build phase (or an old save) the gold now.
 */
export function spareGold(state) {
  return state.phase === 'build' ? state.gold : (state.stats?.callGold ?? state.gold);
}

/**
 * QA 2026-11-30: gold the player leaves lying while enemies break through. Returns null while no
 * lives are missing or the gold buys fewer than CONFIG.stats.idleTowers crossbows.
 */
export function idleGold(gold, lives, start, room = Infinity, depot = false) {
  const cost = CONFIG.buildings.crossbow.cost;
  if (lives >= start || gold < CONFIG.stats.idleTowers * cost) return null;
  // QA 2026-12-01: room – crossbows the map challenge still allows (crossbowRoom); the rest goes into upgrades.
  // QA 2026-12-02: depot – the red stretch lies outside the network, one depot comes first and costs its price.
  const all = Math.floor(Math.max(0, gold - (depot ? CONFIG.buildings.depot.cost : 0)) / cost);
  // QA 2026-12-03 (Rostfluss W12): never „33 Armbrüste“ – at most idleMaxTowers, the rest goes into upgrades (capped).
  const max = CONFIG.stats.idleMaxTowers;
  const out = { gold: Math.floor(gold), towers: Math.min(all, room, max), limited: room < all && room <= max };
  if (all > max && room > max) out.capped = true;
  if (depot) out.depot = true;
  return out;
}

/**
 * QA 2026-12-03 (Rostfluss W12, 458 FP): research points that buy a node now, at a defeat.
 * Returns { fp, node } (node = name of the first researchable node in tree order) or null.
 */
export function idleResearch(state) {
  const fp = Math.floor(state.fp ?? 0);
  const id = Object.keys(CONFIG.tech.nodes).find((n) => checkResearch(state, n).ok);
  return id ? { fp, node: CONFIG.tech.nodes[id].name } : null;
}

/** The research line of the defeat advice: „458 FP lagen ungenutzt: Öffne „Forschung“ …“. */
export function idleResearchText(r) {
  return CONFIG.stats.idleResearch.replace('{fp}', String(r.fp)).replace('{node}', r.node);
}

/**
 * QA 2026-12-02 (Kohlental W13): the gold line when the defeat reason is too little ammo. It names the factories of
 * the reason (idle.fix = { types, counts, cost } from breachReport) with amount and price, not more crossbows:
 * „411 Gold nicht genutzt – das sind +5 Sägewerke, +2 Werkstätten (240 Gold).“ Gold below the price: „… kosten 240 Gold, es fehlen 29.“
 */
export function idleFixText(idle) {
  const parts = idle.fix.types.map((t, i) => fixPart(t, idle.fix.counts[i])).join(', ');
  const lack = idle.fix.cost - idle.gold;
  if (lack > 0) return t('{gold} Gold nicht genutzt – {parts} kosten {cost} Gold, es fehlen {lack}.', { gold: int(idle.gold), parts, cost: int(idle.fix.cost), lack: int(lack) });
  return t('{gold} Gold nicht genutzt – das sind {parts} ({cost} Gold).', { gold: int(idle.gold), parts, cost: int(idle.fix.cost) });
}

/**
 * Clean-Pass (QA 2026-12-03, Rostfluss W9): the gold line names the same step as the reason box → one line in the box:
 * „… Baue +6 Sägewerke, +3 Werkstätten (315 Gold) – du hattest 487 Gold übrig.“ Returns { text, idle } (idle null = merged).
 */
export function mergeIdle(breach, idle) {
  const text = breach?.text ?? '';
  // Clean-Pass (QA 2026-12-03, Kupferschlucht W9): range and firepower – one step with the crossbows the gold buys.
  if (breach?.cause && idle && !idle.fix) {
    return { text: `${breach.cause} ${idleStep(breach, idle)} – ${t('du hattest {n} Gold übrig.', { n: int(idle.gold) })}`, idle: null };
  }
  const a = breach?.fix;
  const b = idle?.fix;
  const same = a && b && a.cost === b.cost && a.types.join() === b.types.join() && a.counts.join() === b.counts.join();
  if (!same) return { text, idle };
  return { text: `${text.replace(/\.$/, '')} – ${t('du hattest {n} Gold übrig.', { n: int(idle.gold) })}`, idle: null };
}

/**
 * Clean-Pass (QA 2026-12-03): the one step of a range or firepower defeat with the free gold as crossbows
 * („Baue 4 Armbrüste direkt am Pfad oder baue Türme aus“). At a limit (challenge, depots) the act of the reason stays.
 */
export function idleStep(breach, idle) {
  const n = idle.towers;
  if (!n || breach.fixed) return breach.act.replace(/\.$/, '');
  const v = { bows: n === 1 ? t('eine Armbrust') : t('{n} Armbrüste', { n }), limit: idle.limited ? t(' bis zur Grenze') : '' };
  if (breach.reason === 'range') return breach.offNet ? t('Baue zuerst ein Depot zur roten Strecke, dann {bows}{limit} dort', v) : t('Baue dort {bows}{limit}', v);
  if (idle.capped) return t('Baue {bows} direkt am Pfad und baue Türme aus', v);
  return idle.limited ? t('Baue {bows} bis zur Grenze am Pfad und baue Türme aus', v) : t('Baue {bows} direkt am Pfad oder baue Türme aus', v);
}

const pct = (part, whole) => (whole > 0 ? Math.round((100 * part) / whole) : 0);

/**
 * End screen model. Everything the player sees after the match, as plain data:
 * key numbers, kills per tower type, spending split, supply rate, wave history and one tip.
 */
export function summarize(state) {
  const s = ensureStats(state);
  const C = CONFIG.stats;
  const won = state.phase === 'won' || !!state.endless; // endless mode starts after the victory
  // QA-Spaß 13.12. (Brand-Schild): the share is the damage share (the same measure as the label), kills for old saves.
  const dealt = s.dealtBy ?? {};
  const dealtSum = Object.values(dealt).reduce((a, b) => a + b, 0);
  const towers = [...new Set([...Object.keys(s.killsBy), ...(dealtSum > 0 ? Object.keys(dealt) : [])])]
    .map((type) => { const kills = s.killsBy[type] ?? 0; return { type, name: def(type).short, kills, share: dealtSum > 0 ? pct(dealt[type] ?? 0, dealtSum) : pct(kills, s.kills) }; })
    .sort((a, b) => b.share - a.share || b.kills - a.kills);
  const spentTotal = s.spent.industry + s.spent.towers + s.spent.network;
  const spent = ['industry', 'towers', 'network'].map((key) => ({ key, label: C.bucketNames[key], gold: s.spent[key], share: pct(s.spent[key], spentTotal) }));
  const goods = Object.entries(s.made)
    .filter(([, n]) => n > 0)
    .map(([good, n]) => ({ good, name: CONFIG.goods[good]?.name ?? good, n }))
    .sort((a, b) => b.n - a.n);
  const ready = s.towerTime > 0 ? pct(s.readyTime, s.towerTime) : 100;
  const best = s.best ? { ...s.best, name: def(s.best.type).name } : null;

  // One tip that explains the most likely reason for a defeat (or praises a clean win).
  // After a defeat a second tip names the enemy type that cost the most lives and its counter (SL-018).
  // Empty towers are the root cause, so the ammo tip comes first; otherwise the enemy tip leads.
  let tip;
  let tip2 = null;
  let tipKind = null; // 'ammo' | 'leak' | null – the end screen drops tips that repeat the breach reason
  const leak = topLeak(s);
  // English: „You lost 6 of 20 lives to swarms.“ (plural, lower case); German keeps the name.
  const leakName = leak && LANG === 'en' ? low(CONFIG.enemies[leak.type].plural ?? leak.name) : leak?.name;
  const leakTip = leak ? C.tips.leak.replace('{name}', leakName).replace('{n}', String(leak.lives))
    .replace('{of}', String(startLives(state))).replace('{counter}', counterTip(state, leak.type)) : null;
  // QA 2026-12-01: no "baue mehr Türme" at the tower limit of the challenge.
  const fewTowers = spentTotal > 0 && s.spent.towers / spentTotal < C.towerShareLow && towerRoom(state) > 0;
  if (state.endless) tip = C.tips.endless.replace('{n}', String(Math.max(0, state.wave - 1 - waveCount(state))));
  else if (won) tip = state.lives >= startLives(state) ? C.tips.flawless : CONFIG.maps[state.mapId]?.wonTip ?? CONFIG.maps[CONFIG.defaultMap].wonTip;
  else if (ready < C.readyWarn * 100) {
    tip = C.tips.ammo.replace('{n}', String(100 - ready));
    // QA 2026-12-01: a missing link of the chain replaces „Baue mehr Depots und Fabriken“.
    const link = towersLinkAdvice(state);
    if (link) tip = `${tip.split('. ')[0]}. ${link.text}`;
    tip2 = leakTip; tipKind = 'ammo';
  }
  else if (leakTip) { tip = leakTip; tipKind = 'leak'; tip2 = fewTowers ? C.tips.fewTowers.replace('{n}', String(pct(s.spent.towers, spentTotal))) : null; }
  else if (fewTowers) tip = C.tips.fewTowers.replace('{n}', String(pct(s.spent.towers, spentTotal)));
  else if (Object.keys(state.tech ?? {}).length < C.fewResearch) tip = C.tips.research;
  else tip = C.tips.upgrade;

  return {
    won,
    endless: !!state.endless,
    difficulty: level(state.difficulty).name,
    startLives: startLives(state),
    wave: state.wave,
    lives: state.lives,
    time: state.time,
    kills: s.kills,
    leaked: s.leaked,
    delivered: s.delivered,
    built: s.built,
    earned: s.earned,
    earlyGold: s.earlyGold,
    fpMade: s.fpMade,
    // Research brought along from earlier campaign maps (campaign.startTech) does not count.
    researched: Object.keys(state.tech ?? {}).filter((t) => !(state.rules === 'campaign' && CONFIG.maps[state.mapId]?.campaign?.startTech?.includes(t))).length,
    ready,
    noTowers: s.towerTime === 0, // QA 2026-12-02: no tower stood in any wave – „ready“ is no praise then
    towers,
    best,
    spent,
    spentTotal,
    goods,
    history: s.history.map((h) => ({ wave: h.wave, lives: h.lives })),
    leak,
    idle: won ? null : idleGold(spareGold(state), state.lives, startLives(state), crossbowRoom(state)),
    idleFp: won ? null : idleResearch(state),
    tip,
    tip2,
    tipKind,
    // QA 06.12. (Säule 7): the endless end screen names Endlos II – chosen milestones and Dauerforschung levels.
    endlessRun: state.endless ? endlessRun(state) : null,
    // QA 06.12.: the end screen names what the acid opened (null without an etched enemy).
    etch: s.etch.foes > 0
      ? { foes: s.etch.foes, dmg: Math.round(s.etch.dmg), kills: s.etch.kills, armor: CONFIG.combat.etchArmor,
        vuln: CONFIG.maps[state.mapId]?.acidVuln ? Math.round(CONFIG.combat.acidVuln * 100) : 0 } : null, // Probe „Säure zersetzt“
    // Probe „Feuer am Osttor“, Stufe 2 (QA 13.12.): the brood the fire caught stands first, not as „Flamme 2 %“ at the bottom.
    broodBurn: s.broodBurn?.n > 0 ? { n: s.broodBurn.n, lives: s.broodBurn.lives } : null,
  };
}

/** { milestones: [{ id, icon, name }], deep: [{ id, name, level }] } of an endless run (deep = Dauerforschung > 0). */
export function endlessRun(state) {
  const pool = CONFIG.milestones.pool;
  const milestones = (state.milestones ?? []).filter((id) => pool[id]).map((id) => ({ id, icon: pool[id].icon, name: pool[id].name }));
  const deep = Object.entries(state.techLevel ?? {}).filter(([id, n]) => n > 0 && CONFIG.tech.nodes[id])
    .map(([id, level]) => ({ id, name: CONFIG.tech.nodes[id].name, level }));
  return { milestones, deep };
}

/**
 * QA 2026-12-02: the tile „Türme feuerbereit“ of the end screen. Without a tower in any wave it shows „–“
 * and „kein Turm gebaut“ in grey (none: true), so it never praises towers the player does not have.
 * After a defeat after wave 1 the sub line names the lost wave. Returns { value, sub, none }.
 */
export function readyTile(m, breach) {
  if (m.noTowers) return { value: '–', sub: CONFIG.stats.noTowerText, none: true };
  const sub = breach && !m.won && m.wave > 1 ? t('Welle {n}: {p} %', { n: m.wave, p: breach.supply }) : '';
  return { value: `${m.ready} %`, sub, none: false };
}

/**
 * Tips under the end screen. Without a breach report: the summary tips. With one (QA 2026-11-30):
 * empty towers say it all (no tip); otherwise at most one tip that is not about ammo (the enemy counter).
 */
export function endTips(m, breach) {
  if (!breach) return [m.tip, m.tip2].filter(Boolean);
  // QA 2026-12-02: „kein Turm“ already says „Baue Armbrüste direkt am Pfad“ – no second tower tip.
  // QA-SOFORT 15.12. (Gletscher W20): „air“ names the flyers and their counter – the leak tip would say it twice.
  // QA-SOFORT 16.12. (Polarnacht W16): the armour box names the counter – the leak tip would say it a second time.
  if (breach.reason === 'ammo' || breach.reason === 'none' || breach.reason === 'air' || breach.armor) return [];
  const t = m.tipKind === 'ammo' ? m.tip2 : m.tip;
  // Clean-Pass (QA 2026-12-03): the box already asks for more towers or upgrades – a tip with the same
  // generic counter („Baue mehr Türme direkt am Pfad …“, the challenge limit) says nothing new.
  const same = [CONFIG.stats.counters.runner[0].text, CONFIG.stats.capped];
  if (t && (breach.reason === 'power' || breach.reason === 'range') && same.some((x) => t.includes(x))) return [];
  return t ? [t] : [];
}
