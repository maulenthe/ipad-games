// Daily order selection is deterministic in UTC and does not read the clock or mutate the game.
import { CONFIG } from '../config.js';
import { scoreOf, scoreFrom } from './score.js';
import { scoreFactor } from './modifiers.js';
import { waveCount, waveGroups } from './waves.js';
import { level, startLives } from './difficulty.js';
import { BENCH } from './dailybench.js';

/**
 * Selects the same order for everyone. A map the player has not unlocked yet is a guest map (guest: true:
 * no stars, no record, no unlock); with CONFIG.daily.guestMaps off it falls back to the tutorial map.
 */
export function dailyOrder(dateUTC, unlocked = CONFIG.campaign.order) {
  const time = dateUTC instanceof Date ? dateUTC.getTime() : new Date(dateUTC).getTime();
  if (!Number.isFinite(time)) throw new RangeError('Invalid UTC date');
  const day = Math.floor(time / CONFIG.daily.dayMs);
  const mod = (n, m) => ((n % m) + m) % m;
  const maps = CONFIG.campaign.order;
  const modifiers = Object.keys(CONFIG.modifiers);
  const mapId = maps[mod(day, maps.length)];
  // Balance 07.12.: the difficulty alternates daily (was 90 days in a row). 15 maps (odd) → in every 30 days each map
  // comes once per difficulty. difficultyShift keeps the switch day 2026-12-07 on its old difficulty (codes stay valid).
  const difficulty = CONFIG.daily.difficulties[mod(day + CONFIG.daily.difficultyShift, CONFIG.daily.difficulties.length)];
  const fair = day >= Math.floor(Date.parse(`${CONFIG.daily.fairFrom}T00:00:00Z`) / CONFIG.daily.dayMs);
  const house = (m) => BENCH[mapId]?.[difficulty]?.[m]?.[1] ?? 0;
  const need = CONFIG.daily.houseShare * level(difficulty).lives;
  // QA-Spaß 07.12.: a modifier that leaves the Werkmeister less than houseShare of the lives gives way to the next one
  // (before fairFrom: the old list CONFIG.daily.skipMods); if none is fair, the one where the Werkmeister keeps the most.
  const skip = (m) => (fair ? house(m) < need : CONFIG.daily.skipMods[m]?.includes(mapId));
  const start = mod(Math.floor(day / maps.length), modifiers.length);
  let pick = start;
  for (let i = 0; i < modifiers.length && skip(modifiers[pick]); i++) pick = mod(pick + 1, modifiers.length);
  if (skip(modifiers[pick])) pick = modifiers.reduce((best, m, i) => (house(m) > house(modifiers[best]) ? i : best), start);
  const modifier = modifiers[pick];
  return {
    date: new Date(day * CONFIG.daily.dayMs).toISOString().slice(0, 10),
    mapId: unlocked.includes(mapId) || CONFIG.daily.guestMaps ? mapId : CONFIG.defaultMap,
    guest: !unlocked.includes(mapId) && !!CONFIG.daily.guestMaps,
    difficulty,
    modifiers: [modifier],
    seed: (Math.imul(day, CONFIG.daily.seedFactor) >>> 0),
  };
}

/**
 * QA-Spaß 06.12. (Gastkarte = Wand für Neulinge, Rostfluss W5): enemy types the order's map brings at least
 * CONFIG.daily.guestEarly waves earlier than any known map (or never met) – [{ type, wave, usual }] in wave order, at most CONFIG.daily.guestFoesMax. usual = first wave of the type
 * on the known maps (null = never met). known: map ids the player has unlocked.
 */
export function guestFoes(order, known = []) {
  const firstOf = (mapId) => {
    const ctx = { rules: 'campaign', mapId };
    const first = new Map();
    for (let n = 1; n <= waveCount(ctx); n++) for (const g of waveGroups(n, ctx)) if (!first.has(g.type)) first.set(g.type, n);
    return first;
  };
  if (known.includes(order.mapId)) return []; // an unlocked map is no guest map
  const usual = new Map();
  for (const id of known) {
    if (id === order.mapId || !CONFIG.maps[id]) continue;
    for (const [type, n] of firstOf(id)) if (!(usual.get(type) <= n)) usual.set(type, n);
  }
  const out = [];
  for (const [type, wave] of firstOf(order.mapId)) {
    if (usual.get(type) <= wave + CONFIG.daily.guestEarly - 1) continue; // one wave earlier is no surprise
    out.push({ type, wave, usual: usual.get(type) ?? null });
    if (out.length >= CONFIG.daily.guestFoesMax) break;
  }
  return out;
}

/** Append a completed date once; replays on the same day do not increase a streak. */
export function recordDaily(history = [], result) {
  const dates = new Map(history.map(item => [item.date, item]));
  const old = dates.get(result.date);
  if (!old || result.points > old.points || (result.points === old.points && (result.stars > old.stars
    || (result.stars === old.stars && result.lives > old.lives)))) dates.set(result.date, { ...result });
  return [...dates.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Number of consecutive completed UTC days ending at the supplied date. */
export function dailyStreak(history, dateUTC) {
  const day = Math.floor(new Date(dateUTC).getTime() / CONFIG.daily.dayMs);
  if (!Number.isFinite(day)) throw new RangeError('Invalid UTC date');
  const dates = new Set(history.map(item => item.date));
  let count = 0;
  while (dates.has(new Date((day - count) * CONFIG.daily.dayMs).toISOString().slice(0, 10))) count++;
  return count;
}

// A checksum detects accidental mistakes, not deliberate forgery: the game has no server or secret.
function checksum(text) {
  let hash = CONFIG.daily.checksumStart;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), CONFIG.daily.seedFactor);
  return (hash >>> 0).toString(36);
}

/** A compact, offline-checkable representation of an already completed result. */
export function encodeResult(result) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result.date) || !CONFIG.maps[result.mapId]
    || !Number.isSafeInteger(result.wave) || result.wave < 0 || !Number.isSafeInteger(result.lives) || result.lives < 0
    || !Number.isSafeInteger(result.points) || result.points < 0 || !Number.isSafeInteger(result.stars) || result.stars < 0 || result.stars > 3) {
    throw new RangeError('Invalid daily result');
  }
  const payload = [result.date, result.mapId, result.wave, result.lives, result.points, result.stars].join('.');
  return `${payload}.${checksum(payload)}`;
}

/** Returns the verified data, or null for an invalid or corrupted code. */
export function verifyResult(code) {
  if (typeof code !== 'string') return null;
  const parts = code.split('.');
  if (parts.length !== CONFIG.daily.codeParts || checksum(parts.slice(0, -1).join('.')) !== parts.at(-1)) return null;
  if (!parts.slice(2, 6).every(x => /^(0|[1-9]\d*)$/.test(x))) return null;
  const [date, mapId, wave, lives, points, stars] = parts;
  const result = { date, mapId, wave: Number(wave), lives: Number(lives), points: Number(points), stars: Number(stars) };
  try {
    if (encodeResult(result) !== code || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) return null;
    return result;
  } catch { return null; }
}

/** Seconds until midnight UTC; the caller supplies the time so tests and replays stay deterministic. */
export function secondsToNextOrder(dateUTC) {
  const time = new Date(dateUTC).getTime();
  if (!Number.isFinite(time)) throw new RangeError('Invalid UTC date');
  const remainder = ((time % CONFIG.daily.dayMs) + CONFIG.daily.dayMs) % CONFIG.daily.dayMs;
  return Math.ceil((CONFIG.daily.dayMs - remainder) / 1000);
}

/** Daily result with the shared SLC-003 points (sim/score.js). */
export function dailyResult(state, stars) {
  if (!state.daily || !['won', 'lost'].includes(state.phase) || state.endless) return null;
  let previousLeaks = 0;
  const series = (state.stats.history ?? []).map(w => {
    const leaks = w.leaked ?? previousLeaks;
    const symbol = leaks > previousLeaks ? '◐' : '●';
    previousLeaks = leaks;
    return symbol;
  }).join('');
  const worst = worstWave(state);
  return {
    date: state.daily.date, mapId: state.mapId, wave: state.wave, lives: Math.max(0, state.lives),
    points: scoreOf(state), stars, series, ...(worst ? { worst } : {}),
  };
}

/**
 * POLISH (QA 06.12., Rostfluss: „Die Werkmeister-Notiz passt nicht zur eigenen Partie“): the wave that cost the player
 * the most ♥ – counted like the Werkmeister's hard waves (tests/daily-bench.mjs): lives before minus lives after each
 * wave, a lost wave down to 0. { wave, lost } (the earlier wave on a tie) or null when no wave cost a life.
 */
export function worstWave(state) {
  const won = state.phase === 'won';
  let before = startLives(state);
  let worst = null;
  for (const w of state.stats?.history ?? []) {
    const lives = won || w.wave < state.wave ? w.lives : 0;
    const lost = before - lives;
    if (lost > 0 && lost > (worst?.lost ?? 0)) worst = { wave: w.wave, lost };
    before = lives;
  }
  // a lost wave the history does not hold yet: it took the rest
  const last = state.stats?.history?.at(-1)?.wave ?? 0;
  if (!won && last < state.wave && before > (worst?.lost ?? 0)) worst = { wave: state.wave, lost: before };
  return worst;
}

// --- Board (Säule 6 „Ergebnis teilbar, ohne Server“): codes of other players, compared on this device -------------

const CODE_RE = /\d{4}-\d{2}-\d{2}\.[a-z0-9-]+\.\d+\.\d+\.\d+\.\d\.[0-9a-z]+/gi;

/** All valid result codes in a pasted text (a whole message or a link with #tb=…), each once, in text order. */
export function findCodes(text) {
  if (typeof text !== 'string') return [];
  const seen = new Set();
  const out = [];
  for (const [code] of text.matchAll(CODE_RE)) {
    const result = verifyResult(code);
    if (!result || seen.has(code)) continue;
    seen.add(code);
    out.push(result);
  }
  return out;
}

/** A name the board can show: no control signs, trimmed, at most CONFIG.daily.nameMax signs (empty = no name). */
export function cleanName(name) {
  return String(name ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CONFIG.daily.nameMax);
}

/**
 * Can this result come from a real match of its day's order (QA 06.12.: the checksum alone is public)?
 * The day fixes difficulty and modifiers, the map fixes the waves. Win: all waves, 1..start lives, stars ≥ 1.
 * Loss: 0 lives, no stars, the lost wave does not count. Points must equal scoreFrom with the factor of the order.
 */
export function dailyPlausible(result) {
  const order = dailyOrder(`${result.date}T00:00:00Z`);
  const waves = waveCount({ rules: 'campaign', mapId: result.mapId });
  const lives = level(order.difficulty).lives;
  const factor = scoreFactor(order.modifiers);
  if (result.wave < 1 || result.wave > waves || result.lives > lives) return false;
  if (result.lives > 0) return result.wave === waves && result.stars >= 1 && result.points === scoreFrom(waves, result.lives, factor);
  return result.stars === 0 && result.points === scoreFrom(result.wave - 1, 0, factor);
}

/**
 * Does a result belong to this order? 'ok', 'day' (another date), 'bad' (impossible for the order of its day)
 * or 'map' (same date, another map: a code of an older version with the locked-map fallback).
 */
export function orderFit(order, result) {
  if (result.date !== order.date) return 'day';
  if (!dailyPlausible(result)) return 'bad';
  return result.mapId === order.mapId ? 'ok' : 'map';
}

/**
 * Adds a rival's result to the board of this order. Only results of this order stay (older days drop out);
 * the same name or the same result replaces the old line; at most CONFIG.daily.rivalsMax lines (the weakest drops).
 */
export function addRival(rivals = [], order, result, name) {
  if (orderFit(order, result) !== 'ok') return rivals.filter((r) => orderFit(order, r) === 'ok');
  const entry = { date: result.date, mapId: result.mapId, wave: result.wave, lives: result.lives, points: result.points, stars: result.stars, name: cleanName(name) };
  const same = (r) => (entry.name && r.name.toLowerCase() === entry.name.toLowerCase())
    || (r.points === entry.points && r.wave === entry.wave && r.lives === entry.lives && r.stars === entry.stars);
  const kept = rivals.filter((r) => orderFit(order, r) === 'ok' && !same(r));
  return rankRows([...kept, entry]).slice(0, CONFIG.daily.rivalsMax);
}

/** Highest points first, then lives, then wave; the order of entry decides a full tie. */
function rankRows(rows) {
  return rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) => b.points - a.points || b.lives - a.lives || b.wave - a.wave || i - j).map(([r]) => r);
}

/**
 * Today's board: own best (if any), the rivals of this order and the optional house row (benchResult), ranked. Rows { name, points, wave, lives, stars, me, rank };
 * equal points, lives and wave share a rank. me: the own row (null without own result).
 */
export function dailyBoard(order, mine, rivals = [], house = null) {
  const own = mine && orderFit(order, mine) === 'ok' ? [{ ...mine, name: '', me: true }] : [];
  // The house row (benchResult) comes last: on a full tie the player stands above it.
  const bot = house && house.date === order.date && house.mapId === order.mapId ? [{ ...house, me: false, house: true }] : [];
  const rows = rankRows([...own, ...rivals.filter((r) => orderFit(order, r) === 'ok').map((r) => ({ ...r, me: false })), ...bot]);
  let rank = 0;
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    rank = prev && prev.points === r.points && prev.lives === r.lives && prev.wave === r.wave ? rank : i + 1;
    r.rank = rank;
  });
  return { rows, me: rows.find((r) => r.me) ?? null, rivals: rows.filter((r) => !r.me).length };
}

/**
 * Own result against a rival's result of the same order. lead: own points − rival points (null without own result),
 * gap: dailyGap(own, rival) (null without own result).
 * rows: points, wave, lives, stars with { key, me, them, better: 'me' | 'them' | null }.
 */
export function compareDaily(order, mine, theirs) {
  const own = mine && orderFit(order, mine) === 'ok' ? mine : null;
  const rows = ['points', 'wave', 'lives', 'stars'].map((key) => {
    const me = own ? own[key] : null;
    const them = theirs[key];
    return { key, me, them, better: me === null || me === them ? null : me > them ? 'me' : 'them' };
  });
  return { fit: orderFit(order, theirs), lead: own ? own.points - theirs.points : null, gap: own ? dailyGap(own, theirs) : null, rows };
}

/**
 * The points gap in play words (QA-Spaß 06.12.): what `a` held more than `b` → { waves, lives }.
 * Held waves: a win holds all, a loss the waves before the lost one (and ends with 0 ♥).
 */
export function dailyGap(a, b) {
  const held = (r) => (r.lives > 0 ? r.wave : Math.max(0, r.wave - 1));
  return { waves: held(a) - held(b), lives: a.lives - b.lives };
}

/** The best rival the player has not beaten yet (the target line of the telegram), or null. */
export function dailyTarget(board) {
  const top = board.rows.find((r) => !r.me);
  if (!top) return null;
  return !board.me || board.me.rank > top.rank ? top : null;
}

/**
 * Säule 6 (SL-Lead 06.12., QA-Spaß „Alleine sehe ich nichts davon“): the studio's main bot as a fixed rival of every order,
 * from the generated table sim/dailybench.js (tests/daily-bench.mjs). → { date, mapId, wave, lives, points, stars, hard, house }
 * or null for an order without a table entry. Points like a player's result (held waves, factor of the order).
 */
export function benchResult(order) {
  const row = BENCH[order.mapId]?.[order.difficulty]?.[order.modifiers?.[0]];
  if (!row) return null;
  const [wave, lives, stars, hard] = row;
  const held = lives > 0 ? wave : Math.max(0, wave - 1);
  return { date: order.date, mapId: order.mapId, wave, lives, stars, hard: [...hard], house: true,
    points: scoreFrom(held, lives, scoreFactor(order.modifiers)) };
}
