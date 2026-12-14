// SL-055 map 8 „Ausgeschöpft“ (CODEX SLC-032, FEEDBACK 2026-12-04): resource fields hold a finite reserve.
// A map with `deplete: { forest: n, ... }` gives every field of that kind n units per tile (a big field far away
// holds more than a small one next to the HQ). An extractor takes its output from the reserve at the start of each
// cycle; at 0 the field is worked out and its extractors stop ('depleted'). Kinds without an entry never run dry.
// state.reserves: array in mapFields() order, units left per field (null = endless), or null on other maps.
// Pure functions, no DOM.
import { CONFIG } from '../config.js';
import { getMap } from './map.js';
import { mapFields } from './fields.js';
import { t, low } from '../i18n.js';

const lookup = new WeakMap(); // map -> Int16Array tile -> field index (-1 = none)

/** Field index (mapFields order) under tile (col, row), or -1. */
export function fieldIndexAt(map, col, row) {
  let idx = lookup.get(map);
  if (!idx) {
    idx = new Int16Array(map.cols * map.rows).fill(-1);
    mapFields(map).forEach((f, i) => { for (const j of f.tiles) idx[j] = i; });
    lookup.set(map, idx);
  }
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return -1;
  return idx[row * map.cols + col];
}

/**
 * QA 09.12. (Ausgeschöpft W12): the worked-out field under tile (col, row) as { good } – no extractor may be built
 * there – or null (no field, an endless field or reserve left).
 */
export function emptyFieldAt(state, col, row) {
  if (!state.reserves) return null;
  const map = getMap(state.mapId);
  const i = fieldIndexAt(map, col, row);
  if (i < 0 || state.reserves[i] == null || state.reserves[i] > 0) return null;
  return { good: mapFields(map)[i].good };
}

/** Units per tile and kind of a map (`deplete`), or null when its fields never run dry. */
export function depleteOf(mapId) {
  return CONFIG.maps[mapId]?.deplete ?? null;
}

/** True when good comes from an extractor whose fields run dry on this map (Balance 10.12.: Tempo panel line). */
export function finiteGood(mapId, good) {
  const per = depleteOf(mapId);
  return !!per && Object.values(CONFIG.buildings).some((d) => d.terrain && per[d.terrain] && d.recipe?.out?.[good]);
}

/** Start reserves of a map: units per field (null = endless), or null for a map without the rule. */
export function initReserves(mapId) {
  const per = depleteOf(mapId);
  if (!per) return null;
  return mapFields(getMap(mapId)).map((f) => (per[f.kind] ? per[f.kind] * f.size : null));
}

/** Field index of extractor b when that field has a finite reserve in this match, else -1. */
export function reserveIndex(state, b) {
  if (!state.reserves) return -1;
  const i = fieldIndexAt(getMap(state.mapId), b.col, b.row);
  return i >= 0 && state.reserves[i] != null ? i : -1;
}

/**
 * Start of a production cycle of extractor b: takes `amount` units from its field.
 * False when the field is worked out (the cycle does not start).
 */
export function takeReserve(state, b, amount) {
  const i = reserveIndex(state, b);
  if (i < 0) return true;
  if (state.reserves[i] < amount) return false;
  state.reserves[i] -= amount;
  return true;
}

/**
 * Reserve of the field under extractor b for the panel and the map:
 * { left, max, rate (units/s of the extractors running on it), waves (≈ waves left at that rate, null when idle) }
 * or null when the field never runs dry. Waves use the average seconds per wave so far (wave + build phase).
 */
export function reserveInfo(state, b, recipeTime) {
  const i = reserveIndex(state, b);
  if (i < 0) return null;
  return fieldReserve(state, i, recipeTime);
}

/** Same as reserveInfo for field index i (map sign). */
export function fieldReserve(state, i, recipeTime) {
  const map = getMap(state.mapId);
  const f = mapFields(map)[i];
  const left = state.reserves?.[i];
  if (!f || left == null) return null;
  const max = depleteOf(state.mapId)[f.kind] * f.size;
  let rate = 0;
  for (const o of state.buildings) {
    if (o.type !== f.extractor || !f.tiles.has(o.row * map.cols + o.col) || o.status === 'offline') continue;
    const d = CONFIG.buildings[o.type];
    let out = 0;
    for (const g in d.recipe.out) out += d.recipe.out[g];
    rate += out / recipeTime(state, o);
  }
  const secPerWave = state.wave > 0 ? state.time / state.wave : CONFIG.reserves.waveSeconds;
  const waves = rate > 0 && left > 0 ? left / (rate * secPerWave) : null;
  return { left, max, rate, waves, kind: f.kind, good: f.good, regrow: regrowOf(state, max) };
}

/** Units a field of start reserve `max` gets back after each endless wave (0 outside endless). */
function regrowOf(state, max) {
  return state.endless ? Math.round(max * CONFIG.reserves.endlessRegrow) : 0;
}

/**
 * Endlos II (05.12.): at the end of an endless wave every finite field grows back by its share (never above the
 * start reserve). Returns the units added over all fields. Counts the regrowths in state.stats.regrow.
 */
export function regrowReserves(state) {
  if (!state.endless || !state.reserves) return 0;
  const fields = mapFields(getMap(state.mapId));
  const per = depleteOf(state.mapId);
  let added = 0;
  state.reserves.forEach((left, i) => {
    if (left == null) return;
    const max = per[fields[i].kind] * fields[i].size;
    const now = Math.min(max, left + regrowOf(state, max));
    added += now - left;
    state.reserves[i] = now;
  });
  if (added > 0) state.stats.regrow = (state.stats.regrow ?? 0) + 1;
  return added;
}

/** Fields with a finite reserve for the map labels: [{ field, left, max }] (empty on other maps). */
export function fieldsLeft(state) {
  if (!state.reserves) return [];
  const fields = mapFields(getMap(state.mapId));
  const per = depleteOf(state.mapId);
  const out = [];
  state.reserves.forEach((left, i) => { if (left != null) out.push({ field: fields[i], left, max: per[fields[i].kind] * fields[i].size }); });
  return out;
}

/** Panel row „Vorrat“: „64 Holz · noch ~3 Wellen“ (short: one row at 1180×820), „Feld leer“. */
export function reserveText(info) {
  const good = CONFIG.goods[info.good].name;
  if (info.left <= 0) return info.regrow ? t('Feld leer · +{n} je Welle', { n: info.regrow }) : t('Feld leer');
  if (info.waves == null) return t('{n} {good} im Feld', { n: Math.ceil(info.left), good });
  if (info.waves < 0.5) return t('{n} {good} · keine Welle mehr', { n: Math.ceil(info.left), good });
  if (info.waves < 1.5) return t('{n} {good} · noch ~1 Welle', { n: Math.ceil(info.left), good });
  return t('{n} {good} · noch ~{w} Wellen', { n: Math.ceil(info.left), good, w: Math.round(info.waves) });
}

/**
 * Fields that ran dry since the last call (for one toast each): their goods. `seen` is the caller's own
 * Set of announced fields (UI state, not saved: after loading a worked-out field is announced once more).
 */
export function newlyEmpty(state, seen) {
  const out = [];
  state.reserves?.forEach((left, i) => {
    if (left != null && left <= 0 && !seen.has(i)) { seen.add(i); out.push(mapFields(getMap(state.mapId))[i].good); }
  });
  return out;
}

/**
 * QA-Spaß 14.12. (Gletscher „Die Tasche wird leer“): a learning stage with `live: 'reserve'` computes its forecast
 * from the player's own mines instead of a fixed wave – the field that runs dry first at today's rate, or null.
 */
export function stageReserve(state, stage, recipeTime) {
  if (stage.live !== 'reserve' || !state.reserves) return null;
  let first = null;
  state.reserves.forEach((left, i) => {
    const r = left == null ? null : fieldReserve(state, i, recipeTime);
    if (r?.waves != null && (!first || r.waves < first.waves)) first = r;
  });
  if (!first) return null;
  return t('Bei deinem Abbau ist das Feld mit {left} {good} nach etwa Welle {w} leer.',
    { left: Math.floor(first.left), good: low(CONFIG.goods[first.good].name), w: state.wave + Math.ceil(first.waves) });
}
