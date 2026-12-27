// The whole game state is one plain object. Fields that start with "_" are derived and never saved.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { buildPath } from './route.js';

export const SAVE_VERSION = 4;

/** `guide` = the first game: the intro runs (the gate cannot fall while it does) and the first attacks are weaker. */
export function newGame(seed = 1, guide = false) {
  const s = {
    saveVersion: SAVE_VERSION, seed, rng: seedRng(seed), nextId: 1,
    t: 0, phase: 'intro', // intro (waits for tower and line) | play | reward | won | lost
    guide, easy: guide,
    gate: CONFIG.gate.hp, gold: CONFIG.start.gold + (guide ? CONFIG.guide.gold : 0),
    depots: [], towers: [], yards: [], lines: [], enemies: [], shells: [], spawns: [],
    freeLines: CONFIG.line.start, tray: { train: 0, wagon: 0 }, bought: { line: 0, train: 0, wagon: 0 },
    wave: 0, waveAt: CONFIG.waves.first, plan: null, // plan = the next attack, known before it comes
    valley: { gold: false, marsh: false, clear: false, depot: false }, offer: null, chosen: 0,
    // round = gold of this attack so far · last = where the gold of the attack before came from · now = life lost per road in this attack · breach = the last breakthrough
    stats: { kills: 0, leak: {}, routes: 0, earned: 0, raids: 0, broken: 0, round: { foes: 0, trains: 0 }, last: null, now: {}, breach: null },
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
/** Shots per second. A tower next to the road fires faster: the enemy is right in front of it. */
export const rateOf = (t) => CONFIG.towers[t.ware].rate * (t.near ? CONFIG.towers.near : 1);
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
/** Price of the next one after buying one now: every purchase makes the next one dearer. */
export function priceNext(s, kind) {
  const T = CONFIG.towers;
  if (kind === 'bolt' || kind === 'shell') return T[kind].price + T.grow * (s.towers.length + 1);
  const spare = kind === 'line' ? s.freeLines : s.tray[kind];
  if (spare > 1) return 0;
  return CONFIG[kind].price + CONFIG[kind].grow * (s.bought[kind] + (spare ? 0 : 1));
}
/** Is this yard a stop of a line (other than `self`)? A yard hangs on one line only, so every line knows what it brings. */
export const yardTaken = (s, id, self = 0) => s.lines.some((l) => l.id !== self && l.stops.includes(id));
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

/** Seconds one train needs for the way out and back: driving, loading at the depot, one short halt at each stop. */
export function lapOf(len, stops) {
  const c = CONFIG.train;
  return 2 * len / c.speed + c.load + (stops - 1) * c.dwell;
}

/**
 * What a line brings per minute, by the rules of `arrive` in step.js: `goods` = units of its ware for each tower,
 * `gold` = gold that comes home. `sec` = seconds until a tower got one engine load (the bots think in it).
 * Used by the label above the finger, the manual and the bots.
 */
export function yieldOf(s, stops, len, trains = 1, wagons = 0) {
  const c = CONFIG.train, n = stops.length - 1, share = goodsShare(stops), towers = Math.round(share * n), lap = lapOf(len, stops.length);
  let goods = 0, gold = 0;
  for (let i = 0; i < trains; i++) { // wagons go to the shortest train first
    const cap = c.cargo + c.wagon * (Math.floor(wagons / trains) + (i < wagons % trains ? 1 : 0)), out = Math.round(cap * share);
    let room = cap - out;
    goods += out;
    for (const id of stops) if (id[0] === 'y') { // the first yard on the way fills its sacks first
      const y = CONFIG.yards[station(s, id).kind], take = Math.min(room, CONFIG.yard.stock, lap / trains / y.every);
      room -= take; gold += take * y.value;
    }
  }
  goods = towers ? goods / towers * 60 / lap : 0;
  return { goods, gold: gold * 60 / lap, sec: goods ? c.cargo * 60 / goods : Infinity };
}
