// Static map data derived from config (never stored in the save).
import { CONFIG } from '../config.js';

/** ART Y: palette of a biome by day (CONFIG.dayPlate); chapter I draws the biome 'day'. */
const DAY_LOOK = { winter: 'winterDay', mountain: 'mountainDay', coast: 'coastDay' };

// bridge (SL-032 map 4): a crossing over water. Nobody builds on it, carriers cross on it.
export const TERRAIN = { ground: 0, path: 1, forest: 2, ore: 3, coal: 4, oil: 5, copper: 6, water: 7, bridge: 8 };
export const TERRAIN_NAMES = ['ground', 'path', 'forest', 'ore', 'coal', 'oil', 'copper', 'water', 'bridge'];

const cache = new Map();

/** Ids of all maps in menu order. */
export function mapIds() {
  return Object.keys(CONFIG.maps);
}

/** Returns the (cached) map model for a map id. */
export function getMap(id) {
  let m = cache.get(id);
  if (!m) {
    const d = CONFIG.maps[id];
    if (!d) throw new Error(`Unbekannte Karte: ${id}`);
    m = buildMap({ id, ...d });
    cache.set(id, m);
  }
  return m;
}

/** Polyline through tile centres: { pts, segLen, len }. */
function makeRoute(points) {
  const pts = points.map(([c, r]) => [c + 0.5, r + 0.5]);
  const segLen = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segLen.push(l);
    len += l;
  }
  return { pts, segLen, len };
}

/**
 * Routes: route 0 is the main path. Every branch ends on a waypoint of the main path
 * (the junction) and continues along it to the exit. Enemies walk one route each.
 * SL-032 map 5: a front (def.fronts) is a route of its own with its own exit gate.
 */
function buildRoutes(def) {
  const main = def.path;
  const routes = [makeRoute(main)];
  const lines = [main]; // drawn polylines (shared parts only once)
  for (const front of def.fronts ?? []) {
    routes.push({ ...makeRoute(front), front: true });
    lines.push(front);
  }
  for (const branch of def.branches ?? []) {
    const [jc, jr] = branch[branch.length - 1];
    const j = main.findIndex(([c, r]) => c === jc && r === jr);
    if (j < 0) throw new Error(`Abzweig endet nicht auf dem Hauptpfad: ${jc},${jr}`);
    routes.push({ ...makeRoute([...branch, ...main.slice(j + 1)]), junction: [jc + 0.5, jr + 0.5] });
    lines.push(branch);
  }
  return { routes, lines };
}

/**
 * Frostsee probe (QA-Spaß 04.12.): the air route – flyers and air ships cut the corner over the frozen lake. It is no
 * path (no terrain, not drawn as a lane, no gate of its own: it ends at the exit of route 0) and stands after the
 * ground routes, so the ground routes keep their numbers and `routes.length` still counts only them.
 */
function buildAir(def, routes) {
  if (!def.airway) return { air: null, airRoute: -1 };
  return { air: { ...makeRoute(def.airway), air: true }, airRoute: routes.length };
}

/**
 * The air route of this match (state or { mapId, rules, learned }), or null. A map whose campaign teaches the air route
 * with a card of id 'airway' (Kohlental, QA-Spaß 16.12.) has it only in the campaign and only once that card is open;
 * classic matches (old saves, long balance tests) keep their flyers on the lane.
 */
export function airOf(state, map = getMap(state.mapId)) {
  if (!map.air) return null;
  const taught = CONFIG.maps[state.mapId].campaign?.learn?.some((st) => st.id === 'airway');
  return !taught || (state.rules === 'campaign' && state.learned?.airway) ? map.air : null;
}

/** The route object of route index `route`: a ground route, the air route, or route 0 for old saves. */
export function routeAt(map, route = 0) {
  if (route === map.airRoute && map.air) return map.air;
  return map.routes[route] ?? map.routes[0];
}

function buildMap(def) {
  const { cols, rows } = def;
  const terrain = new Uint8Array(cols * rows);

  for (const [name, rects] of Object.entries(def.resources)) {
    const code = TERRAIN[name];
    for (const [c0, r0, w, h] of rects) {
      for (let r = r0; r < r0 + h; r++) {
        for (let c = c0; c < c0 + w; c++) if (c >= 0 && r >= 0 && c < cols && r < rows) terrain[r * cols + c] = code;
      }
    }
  }

  // Water before the paths are drawn: a pier over the river is still water for carriers (river rule).
  const wet = new Uint8Array(cols * rows);
  for (let i = 0; i < wet.length; i++) wet[i] = terrain[i] === TERRAIN.water ? 1 : 0;

  // Paths: mark all in-bounds tiles on every polyline (paths may cross water as piers).
  const { routes, lines } = buildRoutes(def);
  for (const line of lines) {
    const pts = line.map(([c, r]) => [c + 0.5, r + 0.5]);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let s = 0; s <= steps; s++) {
        const c = Math.floor(ax + ((bx - ax) * s) / steps);
        const r = Math.floor(ay + ((by - ay) * s) / steps);
        if (c >= 0 && r >= 0 && c < cols && r < rows) terrain[r * cols + c] = TERRAIN.path;
      }
    }
  }

  const day = !!CONFIG.dayPlate?.includes(def.id);
  return {
    id: def.id,
    name: def.name,
    // View only – the day plate: chapter I by day is the biome 'day'; a winter or mountain map by day keeps its biome
    // (ice, pines, train; slopes, domes, peak) and only draws with its day palette (ART W1, Y step 2). look = palette key.
    biome: day && (def.biome ?? 'coal') === 'coal' ? 'day' : def.biome ?? 'coal',
    look: day ? DAY_LOOK[def.biome] ?? 'day' : def.biome ?? 'coal',
    day,
    slopes: def.slopes ?? [],
    trail: def.trail ?? null, // QA-Spaß 15.12.: marker poles of the safe way over the ice (view only, sceneryview.js)
    terraces: def.terraces ?? null, // QA-Spaß 08.12.: map 8 „Ausgeschöpft“ – steps of the open pit (view only)
    slopeFall: def.slopeFall ?? null, // ART U2: downhill direction of the slopes (view only, slopeview.js)
    quays: def.quays ?? [], // ART B2: water rects whose land edges are a quay wall (coast), not a beach
    saltGarden: def.saltGarden ?? null, // ART AH: the lagoon of Salzküste as salt pans (view only, saltview.js)
    fortress: !!def.fortress, // ART AE4: the gates form a fortress (terrain only, by day)
    cols,
    rows,
    terrain,
    hq: def.hq,
    camera: def.camera,
    piers: def.piers ?? null, // names per route (maps with several routes), see CONFIG.maps
    // SL-032 map 4: carriers do not cross water – only bridges (and the enemy path) lead over it.
    bridgesOnly: !!def.bridgesOnly,
    // Kapitel III map 12 „Eisgang“: the ice carries until this wave is over, then the river rule holds (sim/thaw.js).
    thaw: def.thaw ?? null,
    routes,
    ...buildAir(def, routes),
    lines: lines.map((l) => l.map(([c, r]) => [c + 0.5, r + 0.5])),
    // Route 0 under the old names (single-path code and tests).
    pathPts: routes[0].pts,
    segLen: routes[0].segLen,
    pathLen: routes[0].len,
    terrainAt(col, row) {
      if (col < 0 || row < 0 || col >= cols || row >= rows) return -1;
      return terrain[row * cols + col];
    },
    /** Water tile, also under a pier (carriers cross only on bridges). */
    wetAt(col, row) {
      return col >= 0 && row >= 0 && col < cols && row < rows && wet[row * cols + col] === 1;
    },
  };
}

/**
 * SL-032 map 4 (river rule): can carriers go straight from (ax, ay) to (bx, by) (tile units)?
 * False if the line touches water (a pier of the enemy path counts as water) on a map with `bridgesOnly`.
 * Always true on other maps.
 */
export function supplyClear(map, ax, ay, bx, by, state = null) {
  if (!riverOn(map, state)) return true;
  const len = Math.hypot(bx - ax, by - ay);
  const steps = Math.ceil(len / SUPPLY_STEP);
  for (let s = 0; s <= steps; s++) {
    const t = steps ? s / steps : 0;
    if (map.wetAt(Math.floor(ax + (bx - ax) * t), Math.floor(ay + (by - ay) * t))) return false;
  }
  return true;
}
/** Does the river rule hold now? Map 4 always; map 12 „Eisgang“ once its ice broke (state.thawed, sim/thaw.js). */
export function riverOn(map, state = null) {
  return !!map && (map.bridgesOnly || (map.thaw != null && !!state?.thawed));
}
const SUPPLY_STEP = 0.2; // sample spacing of the line test in tiles (finer than any water tile)

/**
 * Exit gate (QA, SL-025): the spot just inside the map edge where the main route leaves the map.
 * Enemies that reach it cost lives. Returns { x, y } in tile units and the direction { dx, dy } of the last segment.
 */
export function gateSpot(map, route = 0) {
  const p = routeAt(map, route).pts;
  const e1 = p[p.length - 1];
  const e0 = p[p.length - 2];
  const l = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1;
  const dx = (e1[0] - e0[0]) / l;
  const dy = (e1[1] - e0[1]) / l;
  const inside = (x, y, m) => x >= m && y >= m && x <= map.cols - m && y <= map.rows - m;
  let d = 0;
  while (d < 4 && !inside(e1[0] - dx * d, e1[1] - dy * d, 0.6)) d += 0.25;
  return { x: e1[0] - dx * (d + 0.5), y: e1[1] - dy * (d + 0.5), dx, dy };
}

/**
 * QA 2026-12-01 (Kupferschlucht): entrance of route `route` – the first on-map spot of its path, where the red arrow
 * stands (render.js). { x, y, dx, dy } in tiles, dx/dy = direction of the first segment (into the map).
 */
export function entrySpot(map, route = 0) {
  const p = (map.routes[route] ?? map.routes[0]).pts;
  const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) || 1;
  const dx = (p[1][0] - p[0][0]) / l;
  const dy = (p[1][1] - p[0][1]) / l;
  const inside = (x, y, m) => x >= m && y >= m && x <= map.cols - m && y <= map.rows - m;
  let d = 0;
  while (d < 4 && !inside(p[0][0] + dx * d, p[0][1] + dy * d, 0.6)) d += 0.25;
  return { x: p[0][0] + dx * (d + 0.6), y: p[0][1] + dy * (d + 0.6), dx, dy };
}

/** Entrances of a map, one per distinct start point (routes that share a start share the entrance; cached). */
export function entriesOf(map) {
  if (!map.entries) {
    const seen = new Set();
    map.entries = [];
    map.routes.forEach((r, route) => {
      const k = `${r.pts[0][0]},${r.pts[0][1]}`;
      if (seen.has(k)) return;
      seen.add(k);
      map.entries.push({ route, ...entrySpot(map, route) });
    });
  }
  return map.entries;
}

/**
 * Art 2026-12-01 (tutorial step 1): box around all routes in tiles { x0, y0, x1, y1 }, `pad` tiles of margin,
 * clipped to the map. The camera fits it so the player sees the whole way from the entrance to the gate.
 */
export function routeBox(map, pad = 0) {
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const r of map.routes) {
    for (const [x, y] of r.pts) {
      box.x0 = Math.min(box.x0, x - 0.5 - pad);
      box.y0 = Math.min(box.y0, y - 0.5 - pad);
      box.x1 = Math.max(box.x1, x + 0.5 + pad);
      box.y1 = Math.max(box.y1, y + 0.5 + pad);
    }
  }
  return { x0: Math.max(0, box.x0), y0: Math.max(0, box.y0), x1: Math.min(map.cols, box.x1), y1: Math.min(map.rows, box.y1) };
}

/** Route index whose exit an enemy of `route` uses: its own for route 0 and fronts, else route 0 (via the junction). */
export function exitRoute(map, route = 0) {
  return map.routes[route]?.front ? route : 0;
}

/** SL-032 map 5: all exit gates of a map: [{ route, x, y, dx, dy }] (route 0 first). Cached per map. */
export function gatesOf(map) {
  if (!map.gates) map.gates = map.routes.map((r, i) => i).filter((i) => i === 0 || map.routes[i].front).map((route) => ({ route, ...gateSpot(map, route) }));
  return map.gates;
}

/** Length of an enemy's route (route 0 for old saves without a route). */
export function routeLen(map, route = 0) {
  return routeAt(map, route).len;
}

/** Writes the position at distance d along a route into out = {x, y} (tile units). */
export function pointOnPath(map, d, out, route = 0) {
  const r = routeAt(map, route);
  const pts = r.pts;
  let rest = d;
  for (let i = 0; i < r.segLen.length; i++) {
    const len = r.segLen[i];
    if (rest <= len || i === r.segLen.length - 1) {
      const t = len > 0 ? Math.min(1, rest / len) : 0;
      out.x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      out.y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      return out;
    }
    rest -= len;
  }
  out.x = pts[0][0];
  out.y = pts[0][1];
  return out;
}
