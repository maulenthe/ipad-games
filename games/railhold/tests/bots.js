// Players for the balance limits in FEEDBACK.md (v0.2): "warten" (one tower, one line), "tuerme" (no yards ever),
// "wirt" (yards, trains, one tower) and "gut" (mixes). Options let a test forbid or prefer things:
// { yards, hills, flat, risk, riskWeight } for places, { special, ban } for the order of the special choices.
import { CONFIG } from '../src/config.js';
import { newGame, station, price, upPrice, yieldOf } from '../src/sim/state.js';
import { applyAction as act } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { blocked, judge, ROAD_IDS } from '../src/sim/ground.js';
import { buildPath } from '../src/sim/route.js';

const pathLen = (s, stops) => buildPath(stops.map((id) => station(s, id))).len;
const trainsOf = (l) => l.trains.length, wagonsOf = (l) => l.trains.reduce((a, t) => a + t.wagons, 0);
const linked = (s, id) => s.lines.some((l) => l.stops.includes(id));
const bring = (s, l, stops = l.stops) => yieldOf(s, stops, stops === l.stops ? l._path.len : pathLen(s, stops), trainsOf(l), wagonsOf(l));

function insert(s, stops, id) { // cheapest place to insert a stop
  let best = null, len = Infinity;
  for (let i = 1; i <= stops.length; i++) {
    const next = [...stops.slice(0, i), id, ...stops.slice(i)], c = pathLen(s, next);
    if (c < len) { len = c; best = next; }
  }
  return best;
}

/** Candidate places: hill tops and a coarse grid. Judged once per ware and ground. */
const places = new Map();
function spots(s, ware) {
  const key = `${ware}${s.valley.clear}${s.valley.marsh}`;
  if (!places.has(key)) {
    const bare = { ...s, towers: [] }, list = [];
    for (const h of CONFIG.hills) list.push([h.x, h.y]);
    for (let y = 80; y < 580; y += 25) for (let x = 60; x < 1130; x += 25) list.push([x, y]);
    places.set(key, list.map(([x, y]) => judge(bare, ware, x, y)).filter((j) => j.ok));
  }
  return places.get(key);
}
const levels = (t) => CONFIG.towers.up.damage ** (t.level - 1);
/** Fire on each road: seconds under fire times damage. */
function defence(s) {
  const d = Object.fromEntries(ROAD_IDS.map((r) => [r, 0]));
  for (const t of s.towers) {
    const j = judge({ ...s, towers: [] }, t.ware, t.x, t.y), c = CONFIG.towers[t.ware];
    for (const r in j.cover) d[r] += j.cover[r] * c.damage * c.rate * (t.near ? CONFIG.towers.near : 1) * (c.splash ? 2 : 1) * levels(t) * (t.stock > 2 ? 1 : 0.6);
  }
  return d;
}
function bestSpot(s, ware, want, opt) {
  let best = null, score = 0;
  for (const j of spots(s, ware)) {
    if ((j.hill && opt.hills === false) || (!j.hill && opt.flat === false) || (j.risk && !j.hill && opt.risk === false) || blocked(s, j.x, j.y)) continue;
    let v = 0;
    for (const r in j.cover) v += j.cover[r] * (want[r] ?? 0.3);
    const d = Math.min(...s.depots.filter((q) => q.ware === ware).map((q) => Math.hypot(q.x - j.x, q.y - j.y)));
    v *= (j.risk ? (opt.riskWeight ?? 0.8) * CONFIG.towers.near : 1) * (1 - d / 1400);
    if (v > score) { score = v; best = j; }
  }
  return best;
}

/** Connects a stop: into the line that suffers least (towers wait longer, less gold), or as a new line. */
function connect(s, id, ware) {
  let pick = null, cost = Infinity;
  for (const l of s.lines) {
    if (id[0] === 't' && station(s, l.stops[0]).ware !== ware) continue;
    const stops = insert(s, l.stops, id), a = bring(s, l), b = bring(s, l, stops), wait = b.sec < Infinity ? b.sec : 0;
    const c = wait + (wait > 22 ? (wait - 22) * 2 : 0) - (a.sec < Infinity ? a.sec * 0.5 : 0) + (a.gold - b.gold) * 0.25;
    if (c < cost) { cost = c; pick = { type: 'route', line: l.id, stops }; }
  }
  const at = station(s, id), depot = s.depots.filter((d) => id[0] === 'y' || d.ware === ware).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
  if (id[0] === 'y' && pick && !s.freeLines && bring(s, s.lines.find((l) => l.id === pick.line), pick.stops).gold < bring(s, s.lines.find((l) => l.id === pick.line)).gold + 12) pick = null; // does not pay
  if (s.lines.length < CONFIG.line.max && price(s, 'line') <= s.gold && depot && (cost > 12 || s.freeLines || !pick)) pick = { type: 'line', stops: [depot.id, id] };
  return pick ? act(s, pick) : false;
}
function firstMove(s, opt) {
  const near = { nw: 1, sw: 1 }, j = bestSpot(s, 'bolt', near, opt);
  act(s, { type: 'build', ware: 'bolt', x: j.x, y: j.y });
  act(s, { type: 'line', stops: ['d0', s.towers[0].id] });
}
const pickSpecial = (s, rank, ban = []) => { // `ban`: never taken while the other one is allowed
  const [a, b] = s.offer, free = [a, b].filter((k) => !ban.includes(k));
  return act(s, { type: 'reward', pick: free.length === 1 ? s.offer.indexOf(free[0]) : rank.indexOf(a) <= rank.indexOf(b) ? 0 : 1 });
};

function supply(s) { // more trains or wagons where the towers wait longest
  const l = s.lines.filter((x) => x.stops.some((q) => q[0] === 't')).sort((a, b) => bring(s, b).sec - bring(s, a).sec)[0];
  if (l && s.tray.train && act(s, { type: 'drop', kind: 'train', target: l.id })) return true;
  if (!l || bring(s, l).sec < 9) return false;
  const kind = price(s, 'train') <= price(s, 'wagon') * 1.4 && trainsOf(l) < 3 ? 'train' : 'wagon';
  return act(s, { type: 'drop', kind, target: l.id });
}
function invest(s) { // a train or wagon that pays for itself within two minutes
  for (const l of s.lines) for (const kind of ['wagon', 'train']) {
    const n = trainsOf(l) + (kind === 'train'), w = wagonsOf(l) + (kind === 'wagon'), gain = yieldOf(s, l.stops, l._path.len, n, w).gold - bring(s, l).gold;
    if (gain * 2.2 > price(s, kind) && act(s, { type: 'drop', kind, target: l.id })) return true;
  }
  return false;
}
function fight(s, opt, wave) { // one purchase for the front; false = nothing left to buy or saving
  const d = defence(s), plan = s.plan ? s.plan.groups.map((g) => g.road) : [], want = {};
  const goal = 5200 * (1 + wave * 0.16);
  for (const r of ROAD_IDS) want[r] = Math.max(0.05, 1 - d[r] / goal) * (plan.includes(r) ? 2.2 : 1);
  const ware = s.depots.some((q) => q.id === 'd1') && s.towers.filter((t) => t.ware === 'shell').length < s.towers.length * 0.45 ? 'shell' : 'bolt';
  const starving = s.lines.some((l) => bring(s, l).sec > 15 && bring(s, l).sec < Infinity);
  if (s.tray.train && supply(s)) return true;
  if (starving && s.gold >= Math.min(price(s, 'train'), price(s, 'wagon'))) if (supply(s)) return true;
  const t = s.towers.filter((q) => q.level < 3).sort((a, b) => upPrice(a) - upPrice(b))[0];
  if (t && upPrice(t) <= price(s, ware) && s.towers.length > 3) return s.gold >= upPrice(t) && act(s, { type: 'up', tower: t.id });
  if (s.gold < price(s, ware)) return false;
  const j = bestSpot(s, ware, want, opt);
  if (!j) return supply(s);
  return act(s, { type: 'build', ware, x: j.x, y: j.y });
}
/** The second depot takes over what lies in the east. */
function moveEast(s) {
  const mine = [];
  for (const l of [...s.lines]) {
    if (l.stops[0] !== 'd0') continue;
    const go = l.stops.slice(1).filter((id) => station(s, id).x > 800), rest = l.stops.filter((id) => !go.includes(id));
    if (!go.length) continue;
    mine.push(...go); act(s, { type: 'route', line: l.id, stops: rest });
  }
  let stops = ['d2'];
  for (const id of mine) stops = insert(s, stops, id);
  if (stops.length > 1) act(s, { type: 'line', stops });
}
const yardsOf = (s, opt) => s.yards.filter((y) => (opt.yards ? opt.yards.includes(y.kind) : true));

const BOTS = {
  warten(s, opt) { if (s.phase === 'intro') firstMove(s, opt); if (s.phase === 'reward') act(s, { type: 'reward', pick: 0 }); },
  tuerme(s, opt) {
    if (s.phase === 'intro') firstMove(s, opt);
    if (s.phase === 'reward') pickSpecial(s, ['marsh', 'depot', 'clear', 'gold']);
    for (const t of s.towers) if (!linked(s, t.id)) connect(s, t.id, t.ware);
    for (let i = 0; i < 3 && fight(s, opt, s.wave); i++);
    for (const t of s.towers) if (!linked(s, t.id)) connect(s, t.id, t.ware);
  },
  wirt(s, opt) {
    if (s.phase === 'intro') firstMove(s, opt);
    if (s.phase === 'reward') pickSpecial(s, ['gold', 'depot', 'marsh', 'clear']);
    for (const y of yardsOf(s, opt)) if (!linked(s, y.id)) connect(s, y.id, 'bolt');
    for (const l of s.lines) { act(s, { type: 'drop', kind: 'train', target: l.id }); act(s, { type: 'drop', kind: 'wagon', target: l.id }); }
  },
  gut(s, opt) {
    if (s.phase === 'intro') firstMove(s, opt);
    if (s.phase === 'reward') pickSpecial(s, opt.special ?? ['gold', 'marsh', 'clear', 'depot'], opt.ban);
    if (s.depots.some((d) => d.id === 'd2') && !s.lines.some((l) => l.stops[0] === 'd2')) moveEast(s);
    for (const t of s.towers) if (!linked(s, t.id)) connect(s, t.id, t.ware);
    // Economy grows with the towers: a yard after the first, third and fifth tower.
    const yards = yardsOf(s, opt), have = yards.filter((y) => linked(s, y.id)).length;
    const next = yards.filter((y) => !linked(s, y.id)).sort((a, b) => Math.hypot(a.x - 590, a.y - 340) / CONFIG.yards[a.kind].value - Math.hypot(b.x - 590, b.y - 340) / CONFIG.yards[b.kind].value)[0];
    if (next && have < (s.towers.length + 1) / 2) connect(s, next.id, 'bolt');
    if (s.towers.length > 2 && s.wave < 15) invest(s);
    for (let i = 0; i < 3 && fight(s, opt, s.wave); i++);
    for (const t of s.towers) if (!linked(s, t.id)) connect(s, t.id, t.ware);
  },
};

/** One move of a bot in a game that runs elsewhere (the soak scene plays through the real loop). */
export const move = (bot, s, opt = {}) => BOTS[bot](s, opt);

/** Plays a whole game; the bot acts every `every` seconds. `opt.first` = the first game of a new player (easier, the intro ends with the second attack). */
export function play(bot, seed, every = { warten: 1, tuerme: 5, wirt: 5, gut: 5 }[bot], until = 30 * 60, opt = {}) {
  const s = newGame(seed, !!opt.first), n = Math.round(every * CONFIG.tickRate);
  for (let i = 0; i < until * CONFIG.tickRate && s.phase !== 'won' && s.phase !== 'lost'; i++) {
    if (i % n === 0 || s.phase === 'reward') BOTS[bot](s, opt);
    if (s.guide && s.wave >= 2) act(s, { type: 'guide', on: false });
    step(s); s._ev.length = 0;
  }
  return s;
}
