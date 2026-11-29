// Match statistics (SL-011): recorded during the simulation, summarised for the end screen.
// Pure and deterministic like the rest of src/sim – the UI only reads summarize().
import { CONFIG } from '../config.js';
import { def } from './network.js';
import { level, startLives } from './difficulty.js';
import { waveCount } from './waves.js'; // circular with waves.js, used only at call time

/** Fresh statistics block for a new match (state.stats). */
export function newStats() {
  return {
    kills: 0, leaked: 0, shots: 0, delivered: 0, built: 0, earlyGold: 0,
    killsBy: {}, // tower type -> kills
    livesBy: {}, // enemy type -> lives it cost (SL-018: tip after a defeat)
    best: null, // { id, type, kills, ups } – the tower with the most kills
    earned: 0, // gold from kills, wave bonus and early calls
    spent: { industry: 0, towers: 0, network: 0 },
    made: {}, // good -> units produced
    fpMade: 0,
    towerTime: 0, // sum over towers of seconds alive during waves ...
    readyTime: 0, // ... of which they had ammo and were in the network
    history: [], // per finished (or lost) wave: { wave, lives, gold, leaked, time }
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
  src.kills = (src.kills ?? 0) + 1;
  s.killsBy[src.type] = (s.killsBy[src.type] ?? 0) + 1;
  if (!s.best || src.kills > s.best.kills || s.best.id === src.id) {
    const ups = src.ups ?? [0, 0];
    if (s.best && s.best.id === src.id) { s.best.kills = src.kills; s.best.ups[0] = ups[0]; s.best.ups[1] = ups[1]; }
    else s.best = { id: src.id, type: src.type, kills: src.kills, ups: [ups[0], ups[1]] };
  }
}

/** An enemy of this type reached the end of the path and cost `lives` lives. */
export function recordLeak(state, type, lives) {
  if (lives <= 0) return;
  const by = (state.stats.livesBy ??= {});
  by[type] = (by[type] ?? 0) + lives;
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

/** Called once per finished wave (and once when the match is lost). */
export function recordWave(state) {
  const s = state.stats;
  const last = s.history[s.history.length - 1];
  if (last && last.wave === state.wave) return; // never twice for the same wave
  s.history.push({ wave: state.wave, lives: state.lives, gold: state.gold, leaked: s.leaked, time: Math.round(state.time) });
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
  const towers = Object.entries(s.killsBy)
    .map(([type, kills]) => ({ type, name: def(type).short, kills, share: pct(kills, s.kills) }))
    .sort((a, b) => b.kills - a.kills);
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
  const leak = topLeak(s);
  const leakTip = leak ? C.tips.leak.replace('{name}', leak.name).replace('{n}', String(leak.lives))
    .replace('{of}', String(startLives(state))).replace('{counter}', C.counters[leak.type] ?? C.counters.runner) : null;
  const fewTowers = spentTotal > 0 && s.spent.towers / spentTotal < C.towerShareLow;
  if (state.endless) tip = C.tips.endless.replace('{n}', String(Math.max(0, state.wave - 1 - waveCount(state))));
  else if (won) tip = state.lives >= startLives(state) ? C.tips.flawless : CONFIG.maps[state.mapId]?.wonTip ?? CONFIG.maps[CONFIG.defaultMap].wonTip;
  else if (ready < C.readyWarn * 100) { tip = C.tips.ammo.replace('{n}', String(100 - ready)); tip2 = leakTip; }
  else if (leakTip) { tip = leakTip; tip2 = fewTowers ? C.tips.fewTowers.replace('{n}', String(pct(s.spent.towers, spentTotal))) : null; }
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
    researched: Object.keys(state.tech ?? {}).length,
    ready,
    towers,
    best,
    spent,
    spentTotal,
    goods,
    history: s.history.map((h) => ({ wave: h.wave, lives: h.lives })),
    leak,
    tip,
    tip2,
  };
}
