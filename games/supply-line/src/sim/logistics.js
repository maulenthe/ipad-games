// Production, delivery requests over the depot network, throughput limits and carriers.
import { CONFIG } from '../config.js';
import { jammerSpots, jamSpeed, noteJammed } from './jammer.js';
import { getNetwork, def, centerOf, depotStats, linkKey } from './network.js';
import { recipeTime, capOf, hqCap, factoryTier } from './tech.js';
import { kindOf } from './buildings.js';
import { recordMade } from './stats.js';
import { talentMul } from './talents.js';
import { takeReserve } from './reserves.js';
import { frozenFor } from './coldoil.js';
import { getMap } from './map.js';
import { advanceOnSlopes, slopeRouteCosts } from './slope.js';
import { waysOn, noteWays } from './ways.js';
import { bondRequest } from './bonds.js';

const L = CONFIG.logistics;

function byId(state, id) {
  for (const b of state.buildings) if (b.id === id) return b;
  return null;
}

/** Refill depot throughput tokens (burst = one second of throughput). */
export function refillTokens(state, dt) {
  const k = Math.min(1, dt / L.loadSmoothing);
  const hub = talentMul(state, 'throughput'); // Großer Umschlag
  for (const b of state.buildings) {
    const d = depotStats(b);
    if (!d) continue;
    const tp = d.throughput * hub;
    b.tokens = b.jam > 0 ? 0 : Math.min(tp, b.tokens + tp * dt); // SL-052 Sappeur: a jammed depot passes nothing
    // Load = moving average of deliveries per second relative to throughput.
    b.load += ((b.sent / dt) / tp - b.load) * k;
    b.sent = 0;
    b.blocked = Math.max(0, b.blocked - dt / L.blockedHold);
  }
}

/** 'ok' | 'busy' | 'full' – depot utilisation class for colours and the info panel. */
export function depotLoadLevel(b) {
  if (b.load >= L.loadFull) return 'full';
  if (b.load >= L.loadWarn || b.blocked > 0) return 'busy';
  return 'ok';
}

function count(map, g, n) {
  map[g] = (map[g] ?? 0) + n;
}

function outTotal(b) {
  let n = 0;
  for (const g in b.output) n += b.output[g];
  return n;
}

/** Lab cycle: uses one unit of the best good in stock and yields its research points. */
function stepLab(state, b, lab, dt) {
  if (b.paused) { b.status = 'paused'; return; } // keeps its stock and the running cycle
  if (!b.working) {
    let pick = null;
    for (const g in lab.fp) if ((b.input[g] ?? 0) >= 1) { pick = g; break; }
    if (!pick) { b.status = 'noInput'; return; }
    b.input[pick] -= 1;
    count(b.used, pick, 1);
    b.fuel = pick;
    b.working = true;
    b.progress = 0;
  }
  b.status = 'working';
  b.progress += dt;
  if (b.progress >= recipeTime(state, b) - 1e-9) {
    const fp = (lab.fp[b.fuel] ?? 0) * talentMul(state, 'fp'); // Feldlabor
    state.fp += fp;
    state.stats.fpMade = (state.stats.fpMade ?? 0) + fp;
    count(b.made, 'fp', fp);
    b.working = false;
    b.progress = 0;
  }
}

export function stepProduction(state, dt) {
  const net = getNetwork(state);
  for (const b of state.buildings) {
    const d = def(b.type);
    if (d.lab) {
      if (!net.online(b)) b.status = 'offline';
      else stepLab(state, b, d.lab, dt);
      continue;
    }
    const r = d.recipe;
    if (!r) continue;
    if (!net.online(b)) { b.status = 'offline'; continue; }
    if (b.thawAt != null && frozenFor(state, b) > 0) { b.status = 'frozen'; continue; } // Probe „Feuer am Osttor“
    if (!b.working) {
      // Probe „Werk mit Weiche“, Sparwerk: every `free`-th cycle takes no input (b.spare counts the paid cycles).
      const every = factoryTier(b)?.free;
      const free = !!every && (b.spare ?? 0) >= every - 1;
      let hasInput = true;
      if (!free) for (const g in r.in) if ((b.input[g] ?? 0) < r.in[g]) hasInput = false;
      let outAmount = 0;
      for (const g in r.out) outAmount += r.out[g];
      const room = outAmount === 0 || outTotal(b) + outAmount <= def(b.type).outCap;
      // SL-055 map 8: an extractor takes its output from the field's reserve; a worked-out field stops it.
      if (hasInput && room && state.reserves && d.terrain && !takeReserve(state, b, outAmount)) {
        b.status = 'depleted';
        continue;
      }
      if (hasInput && room) {
        if (every) b.spare = free ? 0 : (b.spare ?? 0) + 1;
        if (!free) for (const g in r.in) { b.input[g] -= r.in[g]; count(b.used, g, r.in[g]); }
        b.working = true;
        b.progress = 0;
      } else {
        b.status = hasInput ? 'outputFull' : 'noInput';
      }
    }
    if (b.working) {
      b.status = 'working';
      b.progress += dt;
      if (b.progress >= recipeTime(state, b) - 1e-9) {
        for (const g in r.out) { b.output[g] += r.out[g]; count(b.made, g, r.out[g]); recordMade(state, g, r.out[g]); }
        b.working = false;
        b.progress = 0;
      }
    }
  }
}

/** Amount of good g a building can hand out right now (HQ and depots from their store). */
function available(b, g) {
  if (b.store) return b.store[g] ?? 0;
  return b.output[g] ?? 0;
}

function takeFrom(b, g, n = 1) {
  if (b.store) b.store[g] -= n;
  else b.output[g] -= n;
}

/**
 * Depot store (Gesellschafter 07.12., „Depots speichern“): a depot keeps ammo for the towers at it. It fills from the
 * surplus of the works in quiet time and feeds its towers first in a wave. Units per good by stage (0 = no store).
 * The player switches the store per depot (action setStore, b.storeOn); a depot built in the game starts with it on
 * (main.js), the bare rule starts off – the bot tests of every map were measured without stores.
 */
export function depotCap(b) {
  return b.type === 'depot' ? depotStats(b)?.store ?? 0 : 0;
}

const wantCache = new WeakMap(); // state -> { key, map: depot id -> [ammo goods of the towers at it] }

/** Ammo goods depot b stores: the ammo of every tower whose home depot it is. */
export function depotGoods(state, b) {
  const net = getNetwork(state);
  const key = `${state.netRev}|${state.buildings.length}`;
  let c = wantCache.get(state);
  if (!c || c.key !== key) {
    c = { key, map: new Map() };
    for (const t of state.buildings) {
      const ammo = def(t.type).tower?.ammo;
      const home = ammo && net.depotById.get(net.homeOf.get(t.id));
      if (!home || home.type !== 'depot' || !home.storeOn) continue;
      const list = c.map.get(home.id) ?? [];
      if (!list.includes(ammo)) list.push(ammo);
      c.map.set(home.id, list);
    }
    wantCache.set(state, c);
  }
  return c.map.get(b.id) ?? NONE;
}
const NONE = [];

/**
 * Arsenal am Rufknopf (CEO 09.12., Spaß-Tor „Depot mit Weiche“: „wer früh ruft, hat im Arsenal 0–2 von 96 Granaten,
 * und nichts sagt es“): the stock of all depots on the Arsenal way (branch 1) for the ammo of their towers.
 * { have, cap, goods: [{ good, have, cap }] } or null without such a depot. QA 09.12. (Kupferschlucht W12: „Bolzen
 * voll, Spulen 9/64 – die Summe sagt es nicht“): goods = the same per ammo good, in the order the towers ask.
 */
export function arsenalFill(state) {
  let have = 0;
  let cap = 0;
  const goods = [];
  for (const b of state.buildings) {
    if (b.type !== 'depot' || b.branch !== 1 || !b.storeOn) continue;
    const c = depotCap(b);
    for (const g of depotGoods(state, b)) {
      const n = Math.min(c, b.store?.[g] ?? 0);
      cap += c;
      have += n;
      let row = goods.find((x) => x.good === g);
      if (!row) goods.push(row = { good: g, have: 0, cap: 0 });
      row.have += n;
      row.cap += c;
    }
  }
  for (const row of goods) row.have = Math.floor(row.have);
  return cap > 0 ? { have: Math.floor(have), cap, goods } : null;
}

/** The depot with the emptiest store for good g that building b can reach, or null. */
function storeFor(state, net, b, g) {
  let best = null;
  let least = Infinity;
  for (const d of state.buildings) {
    const cap = depotCap(d);
    if (!cap || !net.depotById.has(d.id) || !depotGoods(state, d).includes(g)) continue;
    const have = (d.store[g] ?? 0) + (d.incoming[g] ?? 0);
    if (have >= cap || have >= least || !net.route(net.homeOf.get(b.id), d.id)) continue;
    best = d;
    least = have;
  }
  return best;
}

/**
 * Try to send one unit of good g from src to dst. Consumes one throughput token on every
 * depot along the route. Returns false if the route is missing or a depot is saturated.
 * n (SL-053 Verbund, shared magazine): units in this one carrier – the tokens are paid once. Returns the units sent
 * (truthy) or false.
 */
export function send(state, src, dst, g, n = 1) {
  if (state.carriers.length >= L.maxCarriers) return false;
  const net = getNetwork(state);
  const a = net.homeOf.get(src.id);
  const z = net.homeOf.get(dst.id);
  if (a === undefined || z === undefined) return false;
  const route = net.route(a, z);
  if (!route) return false;
  let depots = route.map((id) => net.depotById.get(id));
  const use = 1 / talentMul(state, 'carry'); // Feldbahn: a carrier brings 2 goods, a unit uses half a token
  const slopes = CONFIG.maps[state.mapId] ? getMap(state.mapId).slopes : [];
  const point = (b) => ({ ...centerOf(b), type: b.type });
  const costsFor = (ds) => slopes.length ? slopeRouteCosts(point(src), ds.map(point), point(dst), slopes, L.slopeThroughput, use) : null;
  let costs = costsFor(depots);
  let ok = true;
  for (let i = 0; i < depots.length; i++) if (depots[i].tokens < (costs?.[i] ?? use)) { depots[i].blocked = 1; ok = false; }
  if (!ok) {
    const alt = L.detourMax > 0
      ? net.detour(L.detourHomes ? net.homesOf(src) : [a], L.detourHomes ? net.homesOf(dst) : [z], (d) => d.tokens < use, route.length + L.detourMax)
      : null;
    if (!alt) return false;
    depots = alt.map((id) => net.depotById.get(id));
    costs = costsFor(depots);
    if (depots.some((d, i) => d.tokens < (costs?.[i] ?? use))) return false;
  }
  noteFlow(state, depots, use);
  for (let i = 0; i < depots.length; i++) { const cost = costs?.[i] ?? use; depots[i].tokens -= cost; depots[i].sent += cost; }
  n = Math.max(1, Math.min(n, Math.floor(available(src, g))));
  takeFrom(src, g, n);
  dst.incoming[g] = (dst.incoming[g] ?? 0) + n;

  const pts = [];
  const ids = []; // SL-054: building id of every point (the ways the carrier runs on)
  const push = (b) => {
    if (ids.length && ids[ids.length - 1] === b.id) return; // a building is its own home depot
    const p = centerOf(b);
    pts.push(p.x, p.y);
    ids.push(b.id);
  };
  push(src);
  for (const d of depots) push(d);
  push(dst);
  let len = 0;
  for (let i = 2; i < pts.length; i += 2) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
  const k = { id: state.nextId++, good: g, to: dst.id, pts, len, d: 0 };
  if (n > 1) k.n = n; // SL-053 Verbund: a full load for a bond
  if (waysOn(state)) { k.w = ids; noteWays(state, ids); } // SL-054 Lebendiges Netz (probe)
  state.carriers.push(k);
  state.stats.delivered += n;
  return n;
}

// SL-050: links that carried goods lately (view only, not saved): state -> Map(linkKey -> sim time).
const flows = new WeakMap();
// SL-050 (QA 03.12.): recent traffic per depot route (view only, not saved): state -> Map(route key -> { ids, rate, at }).
// rate = tokens per second, an exponential average over CONFIG.logistics.trafficWindow.
const traffic = new WeakMap();
function noteFlow(state, depots, use) {
  if (depots.length < 2) return;
  let m = flows.get(state);
  if (!m) { m = new Map(); flows.set(state, m); }
  for (let i = 1; i < depots.length; i++) m.set(linkKey(depots[i - 1].id, depots[i].id), state.time);
  let r = traffic.get(state);
  if (!r) { r = new Map(); traffic.set(state, r); }
  let key = '';
  for (const d of depots) key += `${d.id}>`;
  let e = r.get(key);
  if (!e) { e = { ids: depots.map((d) => d.id), rate: 0, at: state.time }; r.set(key, e); }
  e.rate = e.rate * Math.exp(-(state.time - e.at) / L.trafficWindow) + use / L.trafficWindow;
  e.at = state.time;
}

/** SL-050 (QA 03.12.): depot routes that carried goods lately, [{ ids, rate }] (tokens per second, now). */
export function routeTraffic(state) {
  const out = [];
  const r = traffic.get(state);
  if (!r) return out;
  for (const [key, e] of r) {
    const rate = e.rate * Math.exp(-(state.time - e.at) / L.trafficWindow);
    if (rate < L.trafficMin) { r.delete(key); continue; }
    out.push({ ids: e.ids, rate });
  }
  return out;
}
/** SL-050: true if goods ran over this link within the last `L.flowSeconds` (network view). */
export function linkFlowing(state, key) {
  const at = flows.get(state)?.get(key);
  return at !== undefined && state.time - at <= L.flowSeconds;
}

/** Cheapest source of good g for dst among `list` (online buildings that had g at dispatch start). */
function findSource(net, dst, g, list) {
  if (!list) return null;
  const home = net.homeOf.get(dst.id);
  const dc = centerOf(dst);
  let best = null;
  let bestCost = Infinity;
  const tower = kindOf(dst.type) === 'tower';
  for (const b of list) {
    if (b === dst || available(b, g) < 1) continue;
    if (b.type === 'depot' && !tower) continue; // a depot store is ammo for towers, not stock for works and labs
    const route = net.route(net.homeOf.get(b.id), home);
    if (!route) continue;
    const c = centerOf(b);
    const cost = route.length * 100 + Math.hypot(c.x - dc.x, c.y - dc.y);
    if (cost < bestCost) { bestCost = cost; best = b; }
  }
  return best;
}

/**
 * Probe „★ als Tausch“ (QA-Spaß 14.12., Frostsee: „der ★ ist alles oder nichts“): on a map with `prioYield` n the ★
 * works takes n − 1 shared goods, then goes last until another works took one (b.prioRun counts, dispatch below).
 */
function yielding(state, b) {
  const n = CONFIG.maps[state.mapId]?.prioYield;
  return !!n && (b.prioRun ?? 0) >= n - 1;
}

function rank(state, b) {
  const kind = kindOf(b.type);
  if (kind === 'tower' && b.prio) return CONFIG.priority.towerHigh;
  if (kind === 'processor' && b.prio) { // Werk-Vorrang (probe, Frostsee)
    return yielding(state, b) ? CONFIG.priority.processorYield : CONFIG.priority.processorHigh;
  }
  return CONFIG.priority[kind] ?? 9;
}

/** prioYield: after a delivery of good g to works c – the ★ works counts its own, another works' delivery resets it. */
function notePrioRun(state, c, g, n) {
  if (!CONFIG.maps[state.mapId]?.prioYield || kindOf(c.type) !== 'processor') return;
  if (c.prio) {
    if (state.buildings.some((o) => o !== c && kindOf(o.type) === 'processor' && def(o.type).recipe?.in?.[g])) c.prioRun = (c.prioRun ?? 0) + n;
    return;
  }
  for (const b of state.buildings) if (b.prio && b.prioRun && kindOf(b.type) === 'processor' && def(b.type).recipe?.in?.[g]) b.prioRun = 0;
}

const orderCache = new WeakMap(); // state -> { key, list }

/** Consumers sorted by delivery priority; cached until buildings or priorities change. */
function consumerOrder(state) {
  let prioKey = '';
  for (const b of state.buildings) if (b.prio) prioKey += `${b.id}${yielding(state, b) ? 'y' : ''},`;
  const key = `${state.netRev}|${state.buildings.length}|${prioKey}`;
  const cached = orderCache.get(state);
  if (cached && cached.key === key) return cached.list;
  const list = [];
  for (const b of state.buildings) if (def(b.type).inCap) list.push(b);
  list.sort((p, q) => {
    const pp = rank(state, p);
    const qp = rank(state, q);
    return pp - qp || p.id - q.id;
  });
  orderCache.set(state, { key, list });
  return list;
}

/** Online buildings that can hand out each good right now: Map good -> [building]. */
function sourcesByGood(state, net) {
  const map = new Map();
  for (const b of state.buildings) {
    if (!net.online(b)) continue;
    const bag = b.store ?? b.output;
    for (const g in bag) {
      if (bag[g] < 1) continue;
      let list = map.get(g);
      if (!list) { list = []; map.set(g, list); }
      list.push(b);
    }
  }
  return map;
}

/** SL-056: the HQ with the shortest depot route from building b (ties: the first HQ), or null. */
function nearestHq(net, b, hqs) {
  const home = net.homeOf.get(b.id);
  let best = null;
  let bestLen = Infinity;
  for (const h of hqs) {
    const r = net.route(home, h.id);
    if (r && r.length < bestLen) { best = h; bestLen = r.length; }
  }
  return best;
}

export function dispatch(state) {
  // Requests are handled every few ticks – enough for the eye, much cheaper (STANDARDS §3).
  if (state.tick % L.dispatchEveryTicks !== 0) return;
  const net = getNetwork(state);
  const sources = sourcesByGood(state, net);
  for (const c of consumerOrder(state)) {
    if (c.paused || !net.online(c)) continue; // a paused lab takes no goods (SL-018)
    const caps = def(c.type).inCap;
    for (const g in caps) {
      // SL-053 Verbund: a bond asks as one, at its hub, for the whole shared magazine; a carrier brings a full load.
      const bond = bondRequest(state, c, g, net);
      if (bond && bond.hub !== c) continue;
      const cap = bond ? bond.cap : capOf(state, c, g);
      let have = bond ? bond.have : (c.input[g] ?? 0) + (c.incoming[g] ?? 0);
      if (have < cap * L.requestBelow) c.req[g] = true;
      while (c.req[g] && have < cap) {
        const src = findSource(net, c, g, sources.get(g));
        const sent = src ? send(state, src, c, g, bond ? Math.min(bond.load, cap - have) : 1) : false;
        if (!sent) break;
        have += sent;
        notePrioRun(state, c, g, sent);
      }
      if (have >= cap) c.req[g] = false;
    }
  }
  // Surplus goes to the HQ storage – SL-056 map 9: to the nearest HQ in reach (the main HQ or a Vorposten).
  const hqs = state.buildings.filter((b) => b.type === 'hq');
  if (!hqs.length) return;
  for (const b of state.buildings) {
    const d = def(b.type);
    if (!d.recipe || !net.online(b)) continue;
    const hq = hqs.length === 1 ? hqs[0] : nearestHq(net, b, hqs);
    if (!hq) continue;
    const capHq = hqCap(state, hq);
    for (const g in b.output) {
      if (b.output[g] < d.outCap * L.pushToHqAt) continue;
      // depot stores first, then the HQ – in a wave the carriers and the throughput belong to the towers
      const depot = state.phase === 'wave' ? null : storeFor(state, net, b, g);
      if (depot) send(state, b, depot, g);
      else if (hq.store[g] + hq.incoming[g] < capHq) send(state, b, hq, g);
    }
  }
}

const jamPt = { x: 0, y: 0 };
export function stepCarriers(state, dt) {
  const list = state.carriers;
  const v = L.carrierSpeed * talentMul(state, 'carrierSpeed'); // Flinke Träger
  const slopes = CONFIG.maps[state.mapId] ? getMap(state.mapId).slopes : [];
  const spots = jammerSpots(state); // SL-052 Störsender: carriers near a jammer move slower
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const k = list[i];
    let move = v * dt;
    if (spots) {
      carrierPos(k, jamPt);
      const f = jamSpeed(spots, jamPt.x, jamPt.y);
      if (f < 1) { move *= f; noteJammed(state, k); }
    }
    k.d = slopes.length ? advanceOnSlopes(k.pts, k.d, move, slopes, L.slopeFactor) : k.d + move;
    if (k.d >= k.len) {
      const dst = byId(state, k.to);
      if (dst) {
        const n = k.n ?? 1;
        dst.incoming[k.good] = Math.max(0, (dst.incoming[k.good] ?? 0) - n);
        if (dst.type === 'hq') dst.store[k.good] = Math.min(hqCap(state, dst), dst.store[k.good] + n);
        else if (dst.store) dst.store[k.good] = (dst.store[k.good] ?? 0) + n; // depot store
        else dst.input[k.good] += n;
      }
      continue; // delivered (or lost if the target was demolished)
    }
    list[w++] = k;
  }
  list.length = w;
}

/** Position of a carrier along its polyline (tile units) into out; d defaults to its progress. */
export function carrierPos(k, out, d = k.d) {
  let rest = d;
  const p = k.pts;
  for (let i = 2; i < p.length; i += 2) {
    const len = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    if (rest <= len) {
      const t = len > 0 ? rest / len : 1;
      out.x = p[i - 2] + (p[i] - p[i - 2]) * t;
      out.y = p[i - 1] + (p[i + 1] - p[i - 1]) * t;
      return out;
    }
    rest -= len;
  }
  out.x = p[p.length - 2];
  out.y = p[p.length - 1];
  return out;
}
