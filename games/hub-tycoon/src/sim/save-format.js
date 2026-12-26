// Pure (de)serialisation – testable in Node.
import { CONFIG } from '../config.js';
import { levelById } from './levels.js';
import { migrate } from './migrate.js';

export const serialize = (state) => JSON.stringify(state);

const num = (v, min = -Infinity, max = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const whole = (v, min = 0, max = Infinity) => Number.isInteger(v) && v >= min && v <= max;

/** True if the game can go on with this state: every value the simulation and the picture read is in its place. */
export function isSound(s) {
  const level = levelById(s.level);
  if (!level || !s.cities || typeof s.cities !== 'object' || !Array.isArray(s.routes) || !Array.isArray(s.planes) || !Array.isArray(s.events)) return false;
  if (![s.time, s.peak, s.hall, s.ground].every((v) => num(v, 0)) || ![s.week, s.delivered, s.nextId, s.net, s.rng, s.eventId, s.bought, s.built, s.rushes].every((v) => whole(v))) return false;
  if (s.hall < 1 || s.ground <= 0 || s.peak > 1 || (s.cash !== null && !whole(s.cash))) return false;
  const here = (id) => typeof id === 'string' && Object.hasOwn(s.cities, id);
  const known = level.cities.map(([id]) => id);
  const ids = Object.keys(s.cities);
  if (!ids.length || ids.some((id) => !known.includes(id))) return false;
  for (const id of ids) {
    const c = s.cities[id];
    if (!c || !Array.isArray(c.waiting) || !c.waiting.every((d) => known.includes(d)) || c.waiting.length > 5000) return false;
    if (!num(c.ring, 0, 1) || !num(c.spawn, 0) || !num(c.perMinute, 0) || !whole(c.terminal, 0, CONFIG.build.terminal.max) || !whole(c.runway, 0, CONFIG.build.runway.max)) return false;
  }
  const routes = new Set();
  for (const r of s.routes) {
    if (!r || !whole(r.id, 1) || routes.has(r.id) || !here(r.a) || !here(r.b) || r.a === r.b || !whole(r.color) || !Number.isInteger(r.profit)) return false;
    routes.add(r.id);
  }
  for (const p of s.planes) {
    if (!p || !whole(p.id, 1) || !Object.hasOwn(CONFIG.planes, p.type) || !Array.isArray(p.load) || !p.load.every((d) => known.includes(d))) return false;
    if (!(p.route === null || routes.has(p.route)) || !(p.at === null || here(p.at)) || !(p.to === null || (here(p.to) && here(p.at) && p.to !== p.at))) return false;
    if (!num(p.t, 0) || !num(p.wait) || !(p.paid === null || whole(p.paid))) return false;
    if (p.route !== null && p.at === null) return false; // on a route, but nowhere
  }
  if (s.choice !== null && !(Array.isArray(s.choice) && s.choice.length === 2 && s.choice.every((id) => Object.hasOwn(CONFIG.perks, id)))) return false;
  if (s.rush !== null && !(s.rush && here(s.rush.city) && num(s.rush.warn) && num(s.rush.left) && num(s.rush.due))) return false;
  if (s.over !== null && !(s.over && typeof s.over.won === 'boolean' && (s.over.city === null || here(s.over.city)) && whole(s.over.stars, 0, 3))) return false;
  return true;
}

/** The running level, or null if the save is from the old economy game. Throws if it is broken. */
export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') throw new Error('not a save');
  const state = migrate(data);
  if (state && !isSound(state)) throw new Error('broken save');
  return state;
}
