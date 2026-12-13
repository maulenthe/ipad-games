// Depot network (VISION §4): which depots are connected to the HQ, which tiles are covered,
// which depot serves a building, and depot-to-depot routes. Derived data, cached per state.netRev.
import { CONFIG } from '../config.js';
import { getMap, supplyClear, riverOn } from './map.js';
import { talentAdd } from './talents.js';

const cache = new WeakMap();

export function def(type) {
  return CONFIG.buildings[type];
}

export function centerOf(b) {
  const s = def(b.type).size;
  return { x: b.col + s / 2, y: b.row + s / 2 };
}

/** Effective depot stats of a building at its current stage (null if it is not a depot). */
export function depotStats(b) {
  const d = def(b.type);
  if (!d.depot) return null;
  const level = b.level ?? 1;
  // SL-056: a Vorposten (second HQ) starts small and grows with the stages of a depot.
  if (b.outpost) return level > 1 ? def('depot').upgrades[level - 2] : d.outpost;
  if (level > 1 && b.branch != null) return d.branches[b.branch].tiers[level - 2]; // Probe „Depot/HQ mit Weiche“
  if (b.type === 'hq' && level > 3) {
    const stage = CONFIG.endlessHQ.stages.find(s => s.level === level);
    return stage ? { ...stage, throughput: stage.throughput * stage.starts } : null;
  }
  return level > 1 ? d.upgrades[level - 2] : d.depot;
}

/** Network radius of depot/HQ b in this match (stage + talent „Weites Netz“), or 0 for other buildings. */
export function netRadius(state, b) {
  const d = depotStats(b);
  return d ? d.radius + radiusAdd(state, b) : 0;
}

/**
 * Tiles a depot or HQ b reaches beyond its stage: talent „Weites Netz“ and, for a depot, the `reach` of a Leitstelle
 * (Probe „HQ mit Weiche“, CEO 12.12. „Leitstelle mit eigenem Moment“: the Leitstelle widens every depot).
 */
export function radiusAdd(state, b) {
  let reach = 0;
  if (b.type === 'depot') for (const h of state.buildings ?? []) if (h.type === 'hq' && !h.outpost && h.branch != null) reach = depotStats(h)?.reach ?? 0;
  return talentAdd(state, 'radius') + reach;
}

export function getNetwork(state) {
  let net = cache.get(state);
  if (net && net.rev === state.netRev) return net;
  net = buildNetwork(state);
  cache.set(state, net);
  return net;
}

/**
 * SL-023: network as it would be with one extra building (a placement preview, never stored).
 * `extra` = { id, type, col, row, level }. An extra with the id of a building replaces it (a stage preview).
 */
export function networkWith(state, extra) {
  return buildNetwork({ buildings: [...state.buildings.filter((b) => b.id !== extra.id), extra], netRev: -1, mapId: state.mapId, locks: state.locks, cuts: state.cuts, thawed: state.thawed });
}

/** SL-050 (QA 03.12.): network as it would be with other locked links (lock preview, never stored). */
export function networkWithLocks(state, locks) {
  return buildNetwork({ buildings: state.buildings, netRev: -1, mapId: state.mapId, locks, cuts: state.cuts, thawed: state.thawed });
}

/** SL-050: where the lock chip of a link sits, in tile units (QA 03.12.: off buildings, see linkSpot). */
export function linkMid(l) {
  if (l.spot) return l.spot;
  const a = centerOf(l.a);
  const b = centerOf(l.b);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * QA 2026-12-03: the point on the line a → b nearest to its middle whose tile has no building (blocked(col, row)).
 * Without a free tile on the line: the middle (a tap on the building there opens the building).
 */
export function linkSpot(a, b, blocked) {
  const A = centerOf(a);
  const B = centerOf(b);
  const n = CONFIG.logistics.linkSpotSteps;
  for (let k = 0; k <= n; k++) {
    for (const side of k ? [-1, 1] : [1]) {
      const f = 0.5 + (side * k * 0.5) / (n + 1);
      const x = A.x + (B.x - A.x) * f;
      const y = A.y + (B.y - A.y) * f;
      if (!blocked(Math.floor(x), Math.floor(y))) return { x, y };
    }
  }
  return { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
}

/** SL-050: the link whose middle lies nearest to point (x, y) within r tiles, or null. */
export function linkHit(links, x, y, r) {
  let best = null;
  let bestD = r;
  for (const l of links) {
    const m = linkMid(l);
    const d = Math.hypot(m.x - x, m.y - y);
    if (d <= bestD) { best = l; bestD = d; }
  }
  return best;
}

/** SL-050: key of the link between depots a and b (ids), the same in both directions. */
export function linkKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

/** Map of a state for the river rule (test states without a known map: no rule). */
function mapOf(state) {
  return state.mapId && CONFIG.maps[state.mapId] ? getMap(state.mapId) : null;
}

function buildNetwork(state) {
  const map = mapOf(state);
  // SL-032 map 4: a link or a delivery never crosses water (only bridges lead over it). Map 12: after the thaw.
  const clear = riverOn(map, state) ? (a, b) => supplyClear(map, a.x, a.y, b.x, b.y, state) : () => true;
  const all = state.buildings.filter((b) => depotStats(b));
  const nodes = all.map((b) => ({ b, c: centerOf(b), r: netRadius(state, b) }));
  const tiles = new Set();
  for (const b of state.buildings) {
    const s = def(b.type).size;
    for (let c = 0; c < s; c++) for (let r = 0; r < s; r++) tiles.add(`${b.col + c},${b.row + r}`);
  }
  const taken = (col, row) => tiles.has(`${col},${row}`);
  // SL-056 map 9: every HQ (also a Vorposten) is a root of the network.
  const roots = [];
  nodes.forEach((n, i) => { if (n.b.type === 'hq') roots.push(i); });

  // Adjacency: two depots are linked if one lies within the other's radius.
  // SL-050: a link the player locked (state.locks) carries nothing; it is still listed for the network view.
  const locks = new Set(state.locks ?? []);
  const adj = nodes.map(() => []);
  const pairs = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i].c.x - nodes[j].c.x, nodes[i].c.y - nodes[j].c.y);
      if (!(d <= Math.max(nodes[i].r, nodes[j].r) + 1e-9 && clear(nodes[i].c, nodes[j].c))) continue;
      const key = linkKey(nodes[i].b.id, nodes[j].b.id);
      const locked = locks.has(key);
      const cut = (state.cuts?.[key] ?? 0) > 0; // SL-052: a saboteur cut this link for a while (sim/sabotage.js)
      pairs.push({ i, j, key, locked, cut });
      if (!locked && !cut) { adj[i].push(j); adj[j].push(i); }
    }
  }
  // Connected components of the HQs.
  const connected = new Array(nodes.length).fill(false);
  if (roots.length) {
    const queue = [...roots];
    for (const i of roots) connected[i] = true;
    while (queue.length) {
      const i = queue.shift();
      for (const j of adj[i]) if (!connected[j]) { connected[j] = true; queue.push(j); }
    }
  }
  const live = nodes.map((n, i) => ({ ...n, i })).filter((n) => connected[n.i]);
  const idxById = new Map(nodes.map((n, i) => [n.b.id, i]));

  /** Nearest connected depot covering the point (tile units), or null. */
  function depotAt(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const n of live) {
      const d = Math.hypot(n.c.x - x, n.c.y - y);
      if (d <= n.r + 1e-9 && d < bestD && clear(n.c, { x, y })) { best = n.b; bestD = d; }
    }
    return best;
  }
  // Covered tiles, computed once per tile on demand (the overlay asks for every tile each frame).
  const cols = map?.cols ?? 0;
  const coverGrid = map ? new Int8Array(cols * map.rows).fill(-1) : null;
  function covered(col, row) {
    if (!coverGrid || col < 0 || row < 0 || col >= cols || row >= map.rows) return depotAt(col + 0.5, row + 0.5) !== null;
    const k = row * cols + col;
    if (coverGrid[k] < 0) coverGrid[k] = depotAt(col + 0.5, row + 0.5) !== null ? 1 : 0;
    return coverGrid[k] === 1;
  }

  const homeOf = new Map();
  for (const b of state.buildings) {
    const c = centerOf(b);
    const home = depotStats(b) && connected[idxById.get(b.id)] ? b : depotAt(c.x, c.y);
    if (home) homeOf.set(b.id, home.id);
  }

  /** SL-050: every connected depot that may load or unload at building b (a depot itself: only b), nearest first. */
  function homesOf(b) {
    if (depotStats(b)) return connected[idxById.get(b.id)] ? [b.id] : [];
    const c = centerOf(b);
    return live.filter((n) => Math.hypot(n.c.x - c.x, n.c.y - c.y) <= n.r + 1e-9 && clear(n.c, c))
      .sort((p, q) => Math.hypot(p.c.x - c.x, p.c.y - c.y) - Math.hypot(q.c.x - c.x, q.c.y - c.y) || p.b.id - q.b.id)
      .map((n) => n.b.id);
  }

  /**
   * SL-050 detour: shortest depot chain from any of `starts` to any of `ends` (depot ids) that uses no depot
   * for which `skip(depot)` is true and has at most `maxLen` depots. Deterministic (BFS in adjacency order), or null.
   */
  function detour(starts, ends, skip, maxLen) {
    const goal = new Set(ends);
    const prev = new Array(nodes.length).fill(-2);
    const dist = new Array(nodes.length).fill(0);
    const queue = [];
    for (const id of starts) {
      const i = idxById.get(id);
      if (i === undefined || !connected[i] || prev[i] !== -2 || skip(nodes[i].b)) continue;
      prev[i] = -1; dist[i] = 1; queue.push(i);
    }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q];
      if (goal.has(nodes[i].b.id)) {
        const out = [];
        for (let k = i; k >= 0; k = prev[k]) out.push(nodes[k].b.id);
        return out.reverse();
      }
      if (dist[i] >= maxLen) continue;
      for (const j of adj[i]) {
        if (prev[j] !== -2 || !connected[j] || skip(nodes[j].b)) continue;
        prev[j] = i; dist[j] = dist[i] + 1; queue.push(j);
      }
    }
    return null;
  }

  const routeCache = new Map();
  /** Depot ids from depot a to depot b (inclusive) via BFS, or null. */
  function route(aId, bId) {
    const key = `${aId}>${bId}`;
    if (routeCache.has(key)) return routeCache.get(key);
    const a = idxById.get(aId);
    const t = idxById.get(bId);
    let result = null;
    if (a !== undefined && t !== undefined && connected[a] && connected[t]) {
      const prev = new Array(nodes.length).fill(-1);
      prev[a] = a;
      const queue = [a];
      while (queue.length) {
        const i = queue.shift();
        if (i === t) break;
        for (const j of adj[i]) if (prev[j] < 0 && connected[j]) { prev[j] = i; queue.push(j); }
      }
      if (prev[t] >= 0) {
        result = [];
        for (let i = t; ; i = prev[i]) { result.push(nodes[i].b.id); if (i === a) break; }
        result.reverse();
      }
    }
    routeCache.set(key, result);
    return result;
  }

  return {
    rev: state.netRev,
    depots: live.map((n) => n.b),
    depotById: new Map(live.map((n) => [n.b.id, n.b])),
    depotAt,
    covered,
    homeOf,
    homesOf,
    online: (b) => homeOf.has(b.id),
    route,
    detour,
    /** SL-050: links between depots (at least one end in the network): { a, b, key, locked }. */
    links: pairs.filter((p) => connected[p.i] || connected[p.j])
      .map((p) => ({ a: nodes[p.i].b, b: nodes[p.j].b, key: p.key, locked: p.locked, cut: p.cut, spot: linkSpot(nodes[p.i].b, nodes[p.j].b, taken) })),
  };
}
