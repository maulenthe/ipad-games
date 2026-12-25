// The whole game state is one plain object. Fields that start with "_" are derived and never saved.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { buildPath } from './route.js';
import { planWave } from './waves.js';

export const SAVE_VERSION = 1;

export function newGame(seed = 1) {
  const s = {
    saveVersion: SAVE_VERSION, seed, rng: seedRng(seed), nextId: 1,
    t: 0, phase: 'intro', // intro (waits for the first line) | play | reward | won | lost
    gate: CONFIG.gate.hp,
    depots: [], towers: [], lines: [], enemies: [], shells: [], spawns: [],
    freeLines: CONFIG.line.start, tray: { train: 0, wagon: 0, up: 0 },
    wave: 0, waveAt: CONFIG.waves.first, plan: null, // plan = the next attack, known before it comes
    siteAt: CONFIG.towers.from, rewardAt: CONFIG.reward.every, offer: null,
    stats: { kills: 0, leak: {}, routes: 0, drops: 0 },
  };
  openDepot(s, 0);
  openTower(s, CONFIG.towers.first[0], 'bolt');
  s.plan = planWave(s, 1);
  return derive(s);
}

/** Rebuilds everything that is not saved. */
export function derive(s) { s._ev = []; rebuild(s); return s; }

export const emit = (s, k, x, y, a, b) => { if (s._ev.length < 200) s._ev.push({ k, x, y, a, b }); };

export function openDepot(s, i) {
  const d = CONFIG.depots[i];
  s.depots.push({ id: `d${i}`, ware: d.ware, x: d.x, y: d.y });
}

export function openTower(s, site, ware) {
  const at = CONFIG.sites[site];
  const t = { id: `t${site}`, site, ware, x: at.x, y: at.y, stock: 0, level: 1, cool: 0, aim: 0 };
  s.towers.push(t);
  return t;
}

export function station(s, id) {
  const list = id[0] === 'd' ? s.depots : s.towers;
  for (const x of list) if (x.id === id) return x;
  return null;
}

export const lineWare = (s, line) => station(s, line.stops[0]).ware;
export const stockMax = (t) => Math.round(CONFIG.towers[t.ware].stock * CONFIG.towers.up.stock ** (t.level - 1));
export const rangeOf = (t) => CONFIG.towers[t.ware].range * CONFIG.towers.up.range ** (t.level - 1);
export const damageOf = (t) => CONFIG.towers[t.ware].damage * CONFIG.towers.up.damage ** (t.level - 1);
export const cargoMax = (tr) => CONFIG.train.cargo + tr.wagons * CONFIG.train.wagon;

const legKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Paths of all lines; lines that share a leg run side by side. */
export function rebuild(s) {
  const users = new Map();
  for (const l of s.lines) for (let i = 1; i < l.stops.length; i++) {
    const k = legKey(l.stops[i - 1], l.stops[i]);
    if (!users.has(k)) users.set(k, []);
    users.get(k).push(l.id);
  }
  for (const l of s.lines) {
    l._path = buildPath(l.stops.map((id) => station(s, id)), (i) => {
      const a = l.stops[i], b = l.stops[i + 1], list = users.get(legKey(a, b));
      return (list.indexOf(l.id) - (list.length - 1) / 2) * 13 * (a < b ? 1 : -1);
    });
  }
}

/** Seconds from one visit of the first train to the next, for a path of this length and number of stops. */
export function headway(len, stops, trains = 1) {
  const c = CONFIG.train;
  return (2 * len / c.speed + 2 * (stops - 1) * c.dwell + c.load) / trains;
}
