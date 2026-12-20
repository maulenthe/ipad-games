// Wellen-Aufträge (Gesellschafter 20.12.): before every wave the match hands out one small order for that wave, fitted
// to the map and the state of the network. Met = a small reward (gold or research points), missed = nothing lost.
// Every order asks for a choice: more chain or more defence.
//   stock – „Beende die Welle mit 40 Bolzen im HQ“: more of the main ammo in the HQ stores than today (the chain
//           must make more than the towers fire)
//   clean – „Halte die Welle ohne Verlust“: no life lost in the wave
//   kills – „Dampfmörser: besiege 6 Gegner“: kills of the tower type the player uses least (a second chain)
//   fed   – „Kein Turm steht leer“: no tower stands without ammo for CONFIG.orders.fed.drySeconds
// state.order: { wave, kind, good?, tower?, need, got, failed, done, reward: { gold } | { fp }, base? } or null
// (base: the counters at the first tick of its wave).
// state.orderPay: the reward of the last met order until the action `claimOrder` pays it (the game claims it for the
// player at the end of the wave; a bot that never claims plays as before). Deterministic: the pick uses the seed and
// the wave number, never state.rng (the enemies keep their dice).
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';
import { def } from './network.js';
import { isAvailable, isUnlocked } from './buildings.js';
import { learnBlock } from './learn.js';
import { hqCap } from './tech.js';
import { waveGroups, waveCount } from './waves.js';
import { recordEarn } from './stats.js';

const O = CONFIG.orders;

/** Tower types the player can build now, in the order of CONFIG.buildings. */
function openTowers(state) {
  return Object.keys(CONFIG.buildings).filter((t) => def(t).tower && isAvailable(state, t) && isUnlocked(state, t) && !learnBlock(state, t));
}

function towerCount(state) {
  const n = {};
  for (const b of state.buildings) if (def(b.type).tower) n[b.type] = (n[b.type] ?? 0) + 1;
  return n;
}

/** Whole number in [0, n) from the seed and the wave (a fixed mix, no state.rng). */
function dice(state, wave, n) {
  let t = ((state.seed >>> 0) + Math.imul(wave, 0x9e3779b1)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % n;
}

const up5 = (n) => Math.ceil(n / 5) * 5;

/** The reward of an order of `kind` for wave `wave`: { gold } or { fp } (CONFIG.orders.reward). */
export function orderReward(kind, wave) {
  const R = O.reward;
  return R.fpKinds.includes(kind) ? { fp: Math.round(R.fp.base + R.fp.perWave * wave) } : { gold: up5(R.gold.base + R.gold.perWave * wave) };
}

/** Units of good g in the stores of every HQ. */
export function hqStock(state, g) {
  let n = 0;
  for (const b of state.buildings) if (b.type === 'hq') n += b.store?.[g] ?? 0;
  return Math.floor(n);
}

/**
 * The orders that fit the next wave, in the order of CONFIG.orders.kinds. stock: the ammo of the tower type with the
 * most towers, `gain` units more than the HQ holds now (at least `min`) – only while that fits into `room` of the
 * store. kills: the open tower type with the fewest towers, never the main one – only with two open tower types.
 * fed: only with fed.minTowers towers.
 */
export function orderOffers(state) {
  const wave = state.wave + 1;
  const open = openTowers(state);
  if (!open.length) return [];
  const n = towerCount(state);
  const main = open.reduce((a, t) => ((n[t] ?? 0) > (n[a] ?? 0) ? t : a), open[0]);
  const good = def(main).tower.ammo;
  const out = [{ kind: 'clean', need: 0 }];
  const want = Math.max(O.stock.min, up5(hqStock(state, good) + O.stock.gain));
  if (want <= hqCap(state) * O.stock.room) out.push({ kind: 'stock', good, need: want });
  const side = open.filter((t) => t !== main).reduce((a, t) => (a == null || (n[t] ?? 0) < (n[a] ?? 0) ? t : a), null);
  if (side) {
    const foes = waveGroups(wave, state).reduce((sum, g) => sum + (CONFIG.enemies[g.type]?.air && !def(side).tower.air ? 0 : g.count), 0);
    if (foes) out.push({ kind: 'kills', tower: side, need: Math.max(O.kills.min, Math.round(foes * O.kills.share)) });
  }
  const towers = Object.values(n).reduce((a, b) => a + b, 0);
  if (towers >= O.fed.minTowers) out.push({ kind: 'fed', need: 0 });
  return O.kinds.flatMap((k) => out.filter((x) => x.kind === k));
}

/** Sets state.order for the next wave: one of orderOffers, never the kind of the order before. No order before wave O.fromWave. */
export function rollOrder(state) {
  const wave = state.wave + 1;
  const last = state.order?.kind;
  state.order = null;
  if (wave < O.fromWave || (wave > waveCount(state) && !state.endless)) return;
  const all = orderOffers(state);
  const list = all.length > 1 ? all.filter((x) => x.kind !== last) : all;
  if (!list.length) return;
  const pick = list[dice(state, wave, list.length)];
  state.order = { wave, ...pick, got: 0, failed: false, done: false, reward: orderReward(pick.kind, wave) };
}

/**
 * Every tick of the wave: progress of the order. Its first tick remembers where the counters stand. A kills order is
 * met the moment it reaches its number; stock shows the store now and counts at the end of the wave, as the „hold it“
 * orders (need 0) do.
 */
export function stepOrder(state) {
  const o = state.order;
  if (!o || o.wave !== state.wave || state.phase !== 'wave' || o.failed || o.done) return;
  o.base ??= { lives: state.lives, kills: state.stats.killsBy[o.tower] ?? 0 };
  if (o.kind === 'stock') o.got = Math.min(o.need, hqStock(state, o.good));
  else if (o.kind === 'kills') { o.got = Math.min(o.need, (state.stats.killsBy[o.tower] ?? 0) - o.base.kills); o.done = o.got >= o.need; }
  else if (o.kind === 'clean') o.failed = state.lives < o.base.lives;
  else if (o.kind === 'fed') { const dry = state.stats.waveDry; for (const id in dry) if (dry[id] >= O.fed.drySeconds) o.failed = true; }
}

/**
 * The wave is over (state.js calls this after checkWaveEnd): a met order leaves its reward in state.orderPay, then the
 * order for the next wave is rolled. A lost match settles nothing.
 */
export function endOrder(state) {
  if (state.phase === 'lost') return;
  const o = state.order;
  if (o?.base && o.wave === state.wave) {
    if (o.kind === 'stock') o.got = Math.min(o.need, hqStock(state, o.good));
    if (!o.failed && o.got >= o.need) o.done = true;
    if (o.done) {
      state.orderPay = { ...o.reward, wave: o.wave, kind: o.kind };
      state.stats.orders = (state.stats.orders ?? 0) + 1;
    } else o.failed = true;
  }
  if (state.phase === 'build') rollOrder(state);
}

/** Action `claimOrder`: pays the waiting reward. */
export function claimOrder(state) {
  const pay = state.orderPay;
  if (!pay) return { ok: false, reason: t('Kein Auftrag erfüllt') };
  state.orderPay = null;
  if (pay.gold) { state.gold += pay.gold; recordEarn(state, pay.gold); }
  if (pay.fp) state.fp += pay.fp;
  return { ok: true, gold: pay.gold ?? 0, fp: pay.fp ?? 0, kind: pay.kind };
}

/** For the HUD line: share of the bar (0–1) and the state of the order. A „hold it“ order is full until it fails. */
export function orderProgress(o, got = o.got) {
  const share = o.failed ? 0 : o.need > 0 ? Math.min(1, got / o.need) : 1;
  return { share, state: o.failed ? 'failed' : o.done ? 'done' : 'open' };
}
