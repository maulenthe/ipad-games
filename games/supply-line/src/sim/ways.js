// SL-054 Lebendiges Netz (probe, ART.md C1): every stretch a carrier runs on (building ↔ depot, depot ↔ depot,
// depot ↔ HQ) is a way. Its stage grows with the goods per minute on it (exponential average over CONFIG.ways.window)
// and never shrinks – only demolition removes it: 0 = path, 1 = cart road, 2 = rails. The stage is only a picture
// (no rule reads it), but it is saved: the network looks built, nothing flickers between waves.
// On every map since v0.134.0 (CEO 04.12.: Lebendiges Netz Ja); a map can switch it off with `ways: false`. state.ways = { 'a-b': stage } (building ids, see network.js linkKey).
import { CONFIG } from '../config.js';
import { linkKey } from './network.js';

/** True on maps with the living network: every map unless it says `ways: false`. */
export function waysOn(state) {
  const m = CONFIG.maps[state.mapId];
  return !!m && m.ways !== false;
}

// Not saved (view helpers): state -> Map(key -> { r: goods per second, at: sim time, from: id of the source end }).
const rates = new WeakMap();
// state -> number, +1 on every stage change or removal (the view rebuilds its geometry cache on a change).
const revs = new WeakMap();

/** Stage for `perMin` goods per minute (CONFIG.ways.stages = lower bounds). */
export function stageFor(perMin) {
  const st = CONFIG.ways.stages;
  let s = 0;
  while (s < st.length - 1 && perMin >= st[s + 1]) s += 1;
  return s;
}

/**
 * One good ran along `ids` (building ids in travel order, consecutive ids differ). Called by logistics.send.
 * Returns the number of ways that grew a stage (for tests).
 */
export function noteWays(state, ids) {
  if (!waysOn(state) || ids.length < 2) return 0;
  const win = CONFIG.ways.window;
  state.ways ??= {};
  let m = rates.get(state);
  if (!m) { m = new Map(); rates.set(state, m); }
  let grew = 0;
  for (let i = 1; i < ids.length; i++) {
    const key = linkKey(ids[i - 1], ids[i]);
    let e = m.get(key);
    if (!e) { e = { r: 0, at: state.time, from: ids[i - 1], p: 0 }; m.set(key, e); }
    e.r = e.r * Math.exp(-(state.time - e.at) / win) + 1 / win;
    e.p = Math.max(e.p, e.r);
    e.at = state.time;
    e.from = ids[i - 1];
    const cur = state.ways[key];
    const s = stageFor(e.r * 60);
    if (cur === undefined || s > cur) {
      if (s > (cur ?? 0)) grew += 1;
      state.ways[key] = Math.max(cur ?? 0, s);
      bump(state);
    }
  }
  return grew;
}

/** Goods per minute on a way right now (view: panel, tests). */
export function wayRate(state, key) {
  const e = rates.get(state)?.get(key);
  if (!e) return 0;
  return e.r * Math.exp(-(state.time - e.at) / CONFIG.ways.window) * 60;
}

/** Highest goods per minute of every way since load, sorted (balance of the stage bounds, tests). */
export function wayPeaks(state) {
  const out = [];
  for (const e of rates.get(state)?.values() ?? []) out.push(e.p * 60);
  return out.sort((a, b) => a - b);
}

/** Id of the end the goods came from last on this way (the view grows a new stage from there), or undefined. */
export function wayFrom(state, key) {
  return rates.get(state)?.get(key)?.from;
}

/** Demolition: the ways of building `id` go with it. */
export function dropWays(state, id) {
  if (!state.ways) return;
  const s = String(id);
  for (const key of Object.keys(state.ways)) {
    if (key.split('-').includes(s)) { delete state.ways[key]; rates.get(state)?.delete(key); bump(state); }
  }
}

/** Change counter of the ways of this state (view cache). */
export function waysRev(state) {
  return revs.get(state) ?? 0;
}

function bump(state) {
  revs.set(state, (revs.get(state) ?? 0) + 1);
}

/** Count of ways per stage, e.g. [4, 3, 1] (tests, dev view). */
export function wayCounts(state) {
  const out = CONFIG.ways.stages.map(() => 0);
  for (const key in state.ways ?? {}) out[state.ways[key]] += 1;
  return out;
}
