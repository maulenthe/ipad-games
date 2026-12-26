// The whole game state is one plain object. Fields that start with "_" are derived and never saved.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { buildPath } from './route.js';

export const SAVE_VERSION = 2;

export function newGame(seed = 1) {
  const s = {
    saveVersion: SAVE_VERSION, seed, rng: seedRng(seed), nextId: 1,
    t: 0, phase: 'intro', // intro (waits for tower and line) | play | reward | won | lost
    gate: CONFIG.gate.hp, gold: CONFIG.start.gold,
    depots: [], towers: [], yards: [], lines: [], enemies: [], shells: [], spawns: [],
    freeLines: CONFIG.line.start, tray: { train: 0, wagon: 0 }, bought: { line: 0, train: 0, wagon: 0 },
    wave: 0, waveAt: CONFIG.waves.first, plan: null, // plan = the next attack, known before it comes
    valley: { gold: false, marsh: false, clear: false, depot: false }, offer: null, chosen: 0,
    stats: { kills: 0, leak: {}, routes: 0, earned: 0, raids: 0, broken: 0 },
  };
  openDepot(s, 'd0');
  for (const k in CONFIG.yards) if (CONFIG.yards[k].open) openYard(s, k);
  return derive(s);
}

/** Rebuilds everything that is not saved. */
export function derive(s) { s._ev = []; rebuild(s); return s; }

export const emit = (s, k, x, y, a, b) => { if (s._ev.length < 200) s._ev.push({ k, x, y, a, b }); };

export function openDepot(s, id) {
  const d = CONFIG.depots[id];
  s.depots.push({ id, ware: d.ware, x: d.x, y: d.y });
  emitAt(s, 'depot', d, d.ware);
}
export function openYard(s, kind) {
  const y = CONFIG.yards[kind];
  s.yards.push({ id: `y${kind}`, kind, x: y.x, y: y.y, stock: 12, grow: 0, hp: y.hp, down: false });
  emitAt(s, 'yard', y, kind);
}
const emitAt = (s, k, at, a) => { if (s._ev) emit(s, k, at.x, at.y, a); };

const LISTS = { d: 'depots', t: 'towers', y: 'yards' };
export function station(s, id) {
  const list = s[LISTS[id[0]]];
  if (list) for (const x of list) if (x.id === id) return x;
  return null;
}

export const lineWare = (s, line) => station(s, line.stops[0]).ware;
export const stockMax = (t) => Math.round(CONFIG.towers[t.ware].stock * CONFIG.towers.up.stock ** (t.level - 1));
export const rangeOf = (t) => CONFIG.towers[t.ware].range * (t.hill ? CONFIG.towers.hill : 1) * CONFIG.towers.up.range ** (t.level - 1);
export const damageOf = (t) => CONFIG.towers[t.ware].damage * CONFIG.towers.up.damage ** (t.level - 1);
export const cargoMax = (tr) => CONFIG.train.cargo + tr.wagons * CONFIG.train.wagon;
export const hpMax = (x) => (x.ware ? CONFIG.towers[x.ware].hp * (1 + 0.5 * (x.level - 1)) : CONFIG.yards[x.kind].hp);

/** Share of a train that carries goods out; the rest stays empty for gold. Every stop counts the same. */
export function goodsShare(stops) {
  let t = 0;
  for (let i = 1; i < stops.length; i++) if (stops[i][0] === 't') t++;
  return t / (stops.length - 1);
}

/** Price in gold right now. Spare trains and wagons from the tray and spare lines are free. */
export function price(s, kind) {
  const T = CONFIG.towers;
  if (kind === 'bolt' || kind === 'shell') return T[kind].price + T.grow * s.towers.length;
  if (kind === 'line') return s.freeLines > 0 ? 0 : CONFIG.line.price + CONFIG.line.grow * s.bought.line;
  if (kind === 'train' || kind === 'wagon') return s.tray[kind] > 0 ? 0 : CONFIG[kind].price + CONFIG[kind].grow * s.bought[kind];
  return Infinity;
}
export const upPrice = (t) => CONFIG.towers.up.price[t.level - 1] ?? Infinity;
export const sellPrice = (t) => Math.round(t.paid * CONFIG.towers.refund);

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
      return (list.indexOf(l.id) - (list.length - 1) / 2) * 17 * (a < b ? 1 : -1);
    });
  }
}

/** Seconds from one visit of the first train to the next, for a path of this length and number of stops. */
export function headway(len, stops, trains = 1) {
  const c = CONFIG.train;
  return (2 * len / c.speed + 2 * (stops - 1) * c.dwell + c.load) / trains;
}

/**
 * What a line brings: `sec` = seconds until each of its towers got one full engine load (Infinity without towers),
 * `gold` = gold per minute. Used by the label under the finger and by the bots.
 */
export function yieldOf(s, stops, len, trains = 1, wagons = 0) {
  const lap = headway(len, stops.length, trains), n = stops.length - 1, share = goodsShare(stops), towers = Math.round(share * n);
  const cap = CONFIG.train.cargo + CONFIG.train.wagon * wagons / trains;
  let gold = 0;
  for (const id of stops) if (id[0] === 'y') { const y = CONFIG.yards[station(s, id).kind]; gold += Math.min(60 / y.every, 60 / lap * cap / n) * y.value; }
  return { sec: towers ? lap * n * CONFIG.train.cargo / cap : Infinity, gold };
}
