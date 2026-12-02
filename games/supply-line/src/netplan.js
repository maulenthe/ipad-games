// Network planning (SL-023): what a new depot adds, where a depot pays off, and where a tower's ammo comes from.
// Pure view data (no DOM, no state change). main.js feeds it to render.js and ui.js.
import { CONFIG } from './config.js';
import { getMap, TERRAIN, TERRAIN_NAMES, supplyClear } from './sim/map.js';
import { def, centerOf, getNetwork, networkWith } from './sim/network.js';
import { checkPlacement, isAvailable } from './sim/buildings.js';
import { depotLoadLevel } from './sim/logistics.js';
import { learnBlock } from './sim/learn.js';
import { terrainUnused } from './sim/tech.js';
import { ammoBalance, fixFor, missingLink, linkAdvice } from './sim/supply.js';

const P = CONFIG.netplan;

/** Resource terrain -> the building that works it (first matching type in CONFIG.buildings). */
const EXTRACTOR = {};
for (const [type, d] of Object.entries(CONFIG.buildings)) if (d.terrain && !EXTRACTOR[d.terrain]) EXTRACTOR[d.terrain] = type;

/** Per map: 1 = buildable ground within P.pathNear tiles of the path (a tower spot). Unused resource fields count as ground. */
const pathNearCache = new Map();
function pathNearGrid(state, map) {
  const unused = TERRAIN_NAMES.map((name) => terrainUnused(state, name));
  const key = `${map.id}|${unused.map(Number).join('')}`;
  let g = pathNearCache.get(key);
  if (g) return g;
  g = new Uint8Array(map.cols * map.rows);
  const n = P.pathNear;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const t = map.terrainAt(c, r);
      if (t !== TERRAIN.ground && !unused[t]) continue;
      search: for (let dr = -n; dr <= n; dr++) {
        for (let dc = -n; dc <= n; dc++) {
          if (map.terrainAt(c + dc, r + dr) === TERRAIN.path) { g[r * map.cols + c] = 1; break search; }
        }
      }
    }
  }
  pathNearCache.set(key, g);
  return g;
}

/** Usable resource name of a tile (its extractor is offered on this map), or null. */
function resourceOf(state, t) {
  const name = TERRAIN_NAMES[t];
  const ex = EXTRACTOR[name];
  return ex && isAvailable(state, ex) && !learnBlock(state, ex) ? name : null;
}

/** Resource kinds the network covers now: Set of terrain names. */
function coveredResources(state, map, net) {
  const set = new Set();
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const res = resourceOf(state, map.terrainAt(c, r));
      if (res && !set.has(res) && net.covered(c, r)) set.add(res);
    }
  }
  return set;
}

/**
 * What a depot of `type` at (col, row) adds (SL-023):
 * { connected, tiles: [[c, r]], count, pathSpots, resources: { name: n }, newResources: [name], online: [{ id, type, x, y, tower }] }
 */
export function depotGain(state, type, col, row) {
  const map = getMap(state.mapId);
  const before = getNetwork(state);
  const after = networkWith(state, { id: -1, type, col, row, level: 1 });
  const near = pathNearGrid(state, map);
  const had = coveredResources(state, map, before);
  const gain = { connected: after.depotById.has(-1), tiles: [], count: 0, pathSpots: 0, resources: {}, newResources: [], online: [] };
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const t = map.terrainAt(c, r);
      if (t === TERRAIN.path || t === TERRAIN.water || t === TERRAIN.bridge) continue;
      if (before.covered(c, r) || !after.covered(c, r)) continue;
      gain.tiles.push([c, r]);
      if (near[r * map.cols + c]) gain.pathSpots++;
      const res = resourceOf(state, t);
      if (res) gain.resources[res] = (gain.resources[res] ?? 0) + 1;
    }
  }
  gain.count = gain.tiles.length;
  gain.newResources = Object.keys(gain.resources).filter((n) => !had.has(n));
  for (const b of state.buildings) {
    if (b.type === 'hq' || before.online(b) || !after.online(b)) continue;
    const c = centerOf(b);
    gain.online.push({ id: b.id, type: b.type, x: c.x, y: c.y, tower: !!def(b.type).tower });
  }
  return gain;
}

/** Short text for the placement label: "+14 Felder · 3 am Pfad · Erz neu". */
export function gainLabel(gain) {
  if (!gain.connected) return 'Nicht mit dem HQ verbunden';
  const parts = [`+${gain.count} Felder`];
  if (gain.pathSpots) parts.push(`${gain.pathSpots} Turmplätze`);
  // CEO 2026-11-30: name every resource field the depot adds ("2 Wald"), new kinds with "neu".
  for (const [n, k] of Object.entries(gain.resources)) parts.push(`${k} ${RES_LABEL[n] ?? n}${gain.newResources.includes(n) ? ' neu' : ''}`);
  const towers = gain.online.filter((o) => o.tower).length;
  if (towers) parts.push(`${towers} ${towers === 1 ? 'Turm' : 'Türme'} versorgt`);
  return parts.join(' · ');
}

const RES_LABEL = { forest: 'Wald', ore: 'Erz', coal: 'Kohle', oil: 'Öl', copper: 'Kupfer' };

/**
 * Up to P.suggestions good spots for a new depot (SL-023), best first:
 * [{ col, row, score, reason: 'resource'|'path'|'room'|'online', res: name|null, tiles, spots, online }].
 * Fast estimate: scores the tiles in the new radius that the network does not cover yet.
 */
export function depotSuggestions(state, type = 'depot') {
  const d = def(type);
  if (!d?.depot) return [];
  const map = getMap(state.mapId);
  const net = getNetwork(state);
  const near = pathNearGrid(state, map);
  const had = coveredResources(state, map, net);
  const cols = map.cols;
  const covered = new Uint8Array(cols * map.rows);
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < cols; c++) covered[r * cols + c] = net.covered(c, r) ? 1 : 0;
  const offline = state.buildings.filter((b) => b.type !== 'hq' && !net.online(b)).map(centerOf);
  const rad = d.depot.radius;
  const R = Math.ceil(rad);
  const W = P.weight;
  const cand = [];
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!checkPlacement(state, type, col, row).ok) continue;
      const cx = col + 0.5;
      const cy = row + 0.5;
      let score = 0;
      let path = 0;
      let tiles = 0;
      let spots = 0;
      let resScore = 0;
      let best = null;
      let resTiles = null; // { name: tiles } – shown next to the tower spots
      for (let r = row - R; r <= row + R; r++) {
        for (let c = col - R; c <= col + R; c++) {
          if (c < 0 || r < 0 || c >= cols || r >= map.rows || covered[r * cols + c]) continue;
          if (Math.hypot(c + 0.5 - cx, r + 0.5 - cy) > rad + 1e-9) continue;
          const t = map.terrainAt(c, r);
          if (t === TERRAIN.path || t === TERRAIN.water || t === TERRAIN.bridge) continue;
          if (!supplyClear(map, cx, cy, c + 0.5, r + 0.5)) continue; // SL-032: not over the river
          tiles++;
          const res = resourceOf(state, t);
          if (res) {
            resTiles ??= {};
            resTiles[res] = (resTiles[res] ?? 0) + 1;
            const w = had.has(res) ? W.resource : W.newResource;
            score += w; resScore += w;
            if (!best || (!had.has(res) && had.has(best))) best = res;
          } else if (near[r * cols + c]) { score += W.pathSpot; path += W.pathSpot; spots++; }
          else score += W.ground;
        }
      }
      let on = 0;
      for (const o of offline) if (Math.hypot(o.x - cx, o.y - cy) <= rad + 1e-9 && supplyClear(map, cx, cy, o.x, o.y)) on++;
      score += on * W.offline;
      if (score < P.minScore) continue;
      const reason = on ? 'online' : resScore >= path && best ? 'resource' : path ? 'path' : 'room';
      cand.push({ col, row, score, reason, res: reason === 'resource' ? best : null, tiles, spots, online: on, resTiles });
    }
  }
  cand.sort((a, b) => b.score - a.score || a.row - b.row || a.col - b.col);
  const out = [];
  for (const c of cand) {
    if (out.length >= P.suggestions) break;
    if (out.some((o) => Math.hypot(o.col - c.col, o.row - c.row) <= rad)) continue; // distinct areas only
    out.push(c);
  }
  return out;
}

/** Text for a suggestion marker. */
export function suggestionText(s) {
  if (s.reason === 'online') return `Verbindet ${s.online} Gebäude`;
  if (s.reason === 'resource') return `${RES_LABEL[s.res] ?? s.res} · +${s.tiles} Felder`;
  // CEO 2026-11-30: resource fields next to the tower spots show why one suggestion beats another.
  if (s.reason === 'path') return [`${s.spots} Turmplätze`, ...Object.entries(s.resTiles ?? {}).map(([n, k]) => `${k} ${RES_LABEL[n] ?? n}`)].join(' · ');
  return `+${s.tiles} Felder`;
}

const LOAD_RANK = { ok: 0, busy: 1, full: 2 };

/** Short name of a network node in the tower panel: the HQ is "HQ", never "Depot" (QA 2026-11-30). */
function nodeName(b) {
  return b.type === 'hq' ? 'HQ' : (def(b.type).short ?? def(b.type).name);
}

/**
 * Texts for the tower panel rows "Nachschub" and "Engpass" (QA 2026-11-30).
 * The HQ is not counted as a depot: "Hauptquartier · direkt", "Werkstatt · über das HQ", "Werkstatt · 2 Depots + HQ".
 * The bottleneck names the building to upgrade: "HQ ausgelastet · HQ ausbauen".
 * QA 2026-12-01: a full node is "überlastet" (not "voll", which reads like a good stock), shown red.
 * Returns { source, bottleneck (string|null), level ('busy'|'full'|null) } or null without a source.
 */
export function supplyText(sr) {
  if (!sr || !sr.src) return null;
  const n = sr.depots.filter((d) => d.type !== 'hq').length;
  const viaHq = sr.depots.some((d) => d.type === 'hq');
  const word = n === 1 ? 'Depot' : 'Depots';
  let way;
  if (n) way = `${n} ${word}${viaHq && sr.src.type !== 'hq' ? ' + HQ' : ''}`;
  else way = viaHq && sr.src.type !== 'hq' ? 'über das HQ' : 'direkt';
  const source = `${def(sr.src.type).short ?? def(sr.src.type).name} · ${way}`;
  let bottleneck = null;
  let level = null;
  if (sr.bottleneck) {
    const name = nodeName(sr.bottleneck);
    level = sr.level === 'full' ? 'full' : 'busy';
    bottleneck = `${name} ${level === 'full' ? 'überlastet' : 'ausgelastet'} · ${name} ausbauen`;
  }
  return { source, bottleneck, level };
}

const chainMemo = new WeakMap();

/**
 * QA 2026-12-02: the one measured step for the ammo chain of good `good`, shared by the warning on the map,
 * the wave report and the wave preview (same step, same name as in the build bar):
 * 1. a link of the chain is missing („Baue ein Sägewerk für Holz“), 2. the chain makes less ammo than the
 * towers use in a fight („Zu wenig Bolzen: baue ein Sägewerk“). Returns { act (≤ 32 characters, the warning line),
 * hint (wave preview), text (full sentence, report) } or null when the chain is complete and large enough.
 */
export function chainAdvice(state, good) {
  const ups = state.buildings.reduce((n, b) => n + (b.ups ? b.ups[0] + b.ups[1] : 0), 0);
  const key = `${good}|${state.netRev}|${state.buildings.length}|${ups}|${Object.keys(state.tech ?? {}).length}`;
  let memo = chainMemo.get(state);
  if (!memo) chainMemo.set(state, (memo = new Map()));
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 8) memo.clear();
  const res = measureChain(state, good);
  memo.set(key, res);
  return res;
}

function measureChain(state, good) {
  const link = linkAdvice(missingLink(state, good));
  if (link) return { act: link.act, hint: link.act, text: link.text };
  const tower = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].tower?.ammo === good);
  const bal = tower ? ammoBalance(state, tower) : null;
  if (!bal || bal.need <= bal.made) return null;
  return fixAdvice(state, good, bal.made, bal.need);
}

/** „Zu wenig Bolzen: baue ein Sägewerk“ for a gap between made and need per minute (fixFor), or null. */
function fixAdvice(state, good, made, need) {
  const fix = fixFor(state, good, [], made, need - made);
  if (!fix?.types.length) return null;
  const names = fix.types.map((t) => def(t).short ?? def(t).name);
  const one = fix.types.length === 1 ? `${CONFIG.missingLink.neuter.includes(fix.types[0]) ? 'ein' : 'eine'} ${names[0]}` : names.join(' + ');
  const name = CONFIG.goods[good].name;
  const hint = `Zu wenig ${name}: baue ${one}`;
  const act = hint.length <= 32 ? hint : `Mehr ${name}: baue ${one}`.length <= 32 ? `Mehr ${name}: baue ${one}` : `Baue ${one}`;
  return { act, hint, text: `${hint}.` };
}

/**
 * QA 2026-12-01: the one best step after a wave with empty towers (check from supplyCheck), measured in this order:
 * 1. a link of the chain is missing („Baue ein Sägewerk für Holz“), 2. the chain makes less ammo than the towers
 * use („Zu wenig Bolzen: baue eine Werkstatt“), 3. a node on the way of the emptiest tower is busy („HQ überlastet ·
 * HQ ausbauen“), 4. else the way is too long („Baue ein Depot nahe den leeren Türmen“) or, for a short gap, new towers
 * were still filling up („Kurz leer: rufe, wenn die Türme voll sind“). null without a shortage.
 */
export function supplyAdvice(state, check) {
  if (!check || check.ok) return null;
  const chain = check.ammo ? chainAdvice(state, check.ammo) : null;
  if (chain) return chain.hint;
  // QA 2026-12-02: the forecast measured the wave's demand – more than the chain makes means more production.
  const dem = check.demand;
  if (dem && dem.need > dem.made) {
    const fix = fixAdvice(state, dem.good, dem.made, dem.need);
    if (fix) return fix.hint;
  }
  const b = check.id != null ? state.buildings.find((x) => x.id === check.id) : null;
  const st = b ? supplyText(supplyRoute(state, b)) : null;
  if (st?.bottleneck) return st.bottleneck;
  // Nothing measured: a short gap is mostly new towers still filling up; a long one is a long way.
  return check.level === 'fair' ? 'Kurz leer: rufe, wenn die Türme voll sind' : 'Baue ein Depot nahe den leeren Türmen';
}

/**
 * Supply route of a tower (SL-023): where its ammo comes from and which depot slows it down.
 * Returns null for buildings without inputs, else
 * { good, online, src (building|null), pts: [x, y, ...] (tiles), depots: [building], bottleneck (depot|null), level }.
 */
export function supplyRoute(state, b) {
  const d = def(b.type);
  const goods = d.inCap ? Object.keys(d.inCap) : [];
  if (!goods.length) return null;
  const good = goods[0];
  const net = getNetwork(state);
  const res = { good, online: net.online(b), src: null, pts: [], depots: [], bottleneck: null, level: 'ok' };
  if (!res.online) return res;
  const home = net.homeOf.get(b.id);
  const bc = centerOf(b);
  let best = null;
  let bestCost = Infinity;
  let bestRoute = null;
  for (const s of state.buildings) {
    if (s === b || !net.online(s)) continue;
    const sd = def(s.type);
    const makes = s.type === 'hq' ? (s.store?.[good] ?? 0) >= 1 : !!sd.recipe?.out?.[good];
    if (!makes) continue;
    const route = net.route(net.homeOf.get(s.id), home);
    if (!route) continue;
    const c = centerOf(s);
    const stock = s.type === 'hq' ? s.store[good] : (s.output?.[good] ?? 0);
    // Same order as the dispatcher (fewest depots, then distance); empty sources rank behind.
    const cost = route.length * 100 + Math.hypot(c.x - bc.x, c.y - bc.y) + (stock >= 1 ? 0 : 1000);
    if (cost < bestCost) { bestCost = cost; best = s; bestRoute = route; }
  }
  if (!best) return res;
  res.src = best;
  res.depots = bestRoute.map((id) => net.depotById.get(id));
  const push = (p) => {
    const n = res.pts.length;
    if (n && Math.abs(res.pts[n - 2] - p.x) < 1e-6 && Math.abs(res.pts[n - 1] - p.y) < 1e-6) return;
    res.pts.push(p.x, p.y);
  };
  push(centerOf(best));
  for (const dep of res.depots) push(centerOf(dep));
  push(bc);
  if (!starving(state, b)) return res;
  for (const dep of res.depots) {
    const lvl = depotLoadLevel(dep);
    if (LOAD_RANK[lvl] > LOAD_RANK[res.level]) { res.level = lvl; res.bottleneck = dep; }
  }
  return res;
}

/**
 * Spielgefühl 2026-12-01: a busy depot is only a bottleneck if the tower really lacks ammo. Before, a new
 * tower in the first build phase said „HQ ausgelastet · HQ ausbauen“ while the HQ simply filled it.
 * Wave: the tower is low or empty now, or stood empty for `stats.drySeconds` in this wave (stays, no flicker).
 * Build phase: the tower is the one the last wave report names („Engpass … Zeigen ›“ leads to its panel).
 */
export function starving(state, b) {
  if (state.phase === 'wave') {
    if (b.status === 'noAmmo' || b.status === 'lowAmmo') return true;
    return (state.stats?.waveDry?.[b.id] ?? 0) >= CONFIG.stats.drySeconds;
  }
  return state.stats?.history?.at(-1)?.dry?.id === b.id;
}
