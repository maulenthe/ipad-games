// Pure (de)serialisation – testable in Node. A save holds the shop before a wave (or a won run); the pools of a
// running wave (state.rt) are rebuilt on load.
import { CONFIG } from '../config.js';
import { migrate } from './migrate.js';
import { createRuntime } from './state.js';
import { recalc } from './mods.js';

export function serialize(state) {
  return JSON.stringify(state, (key, value) => (key === 'rt' ? undefined : value));
}

const count = (v) => Number.isInteger(v) && v >= 0;

/** Throws when a save could not be played: a value the game would trip over later (unknown type, broken number). */
function check(s) {
  const bad = (what) => { throw new Error(`broken save (${what})`); };
  if (s.phase !== 'shop' && s.phase !== 'won') bad('phase');
  if (!CONFIG.cores[s.kind] || !count(s.danger) || s.danger > CONFIG.danger.levels) bad('core');
  if (!count(s.wave) || s.wave < 1 || !count(s.light) || !Number.isFinite(s.seed) || !Number.isFinite(s.rng) || !count(s.nextId)) bad('numbers');
  if (!s.core || !(s.core.hp > 0) || !(s.core.maxHp > 0)) bad('life');
  if (!Array.isArray(s.units) || !s.units.length || s.units.length > CONFIG.slots) bad('units');
  for (const u of s.units) if (!u || !CONFIG.units[u.type] || !count(u.tier) || u.tier < 1 || u.tier > CONFIG.tier.max || !count(u.paid) || !count(u.id) || !(u.dealt >= 0) || !Number.isFinite(u.dealt)) bad('unit');
  if (!Array.isArray(s.items) || s.items.some(id => !CONFIG.items[id])) bad('items');
  if (!s.shop || !Array.isArray(s.shop.offers) || !count(s.shop.rerolls)) bad('shop');
  for (const o of s.shop.offers) if (!o || !(o.kind === 'unit' ? CONFIG.units : o.kind === 'item' ? CONFIG.items : {})[o.type] || !count(o.price)) bad('offer');
  if (!s.stats || !count(s.stats.kills) || !count(s.stats.collected) || !s.stats.by || typeof s.stats.by !== 'object') bad('stats');
  if (s.last && (!count(s.last.collected) || !count(s.last.interest) || !s.last.by || typeof s.last.by !== 'object' || !count(s.last.swept) || !count(s.last.bosses) || !count(s.last.down) || (s.last.boss && !CONFIG.enemies[s.last.boss]))) bad('last wave');
}

/** Returns the state, or null for a run of the game before v0.16 (it cannot go on). Throws on a broken save. */
export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') throw new Error('broken save');
  const state = migrate(data);
  if (!state) return null;
  check(state);
  state.rt = createRuntime();
  recalc(state);
  return state;
}
