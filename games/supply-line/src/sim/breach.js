// Defeat on the map (SL-024 part 2, CEO 2026-11-29): where did the front break, and why?
// Pure: reads the state, changes nothing. main.js / render.js show the result after a defeat:
// the gate with a red label, towers without ammo with a red ring, the last gap before the gate as a red stretch.
import { CONFIG } from '../config.js';
import { getMap, gateSpot, exitRoute, routeLen } from './map.js';
import { def, centerOf } from './network.js';
import { towerStats, signalFactor } from './towers.js';
import { ensureStats } from './stats.js';

const B = CONFIG.breach;

/** Reach of every tower: { id, x, y, r, min } in tiles (range incl. signal bonus). */
function reaches(state) {
  const out = [];
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    out.push({ id: b.id, x: c.x, y: c.y, r: t.range * signalFactor(state, b), min: t.minRange ?? 0 });
  }
  return out;
}

function covered(list, x, y) {
  for (const t of list) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d <= t.r + 1e-9 && d >= t.min) return true;
  }
  return false;
}

/**
 * Path coverage: share of the path (inside the map) that at least one tower reaches, and the gaps
 * (stretches of at least gapMin tiles without a tower). A gap: { route, len, end, pts } – end = distance of
 * its end from the gate along the route (0 = it reaches the gate), pts = sample points [x, y] for drawing.
 */
export function pathCoverage(state) {
  const map = getMap(state.mapId);
  const list = reaches(state);
  const inside = (x, y) => x >= 0 && y >= 0 && x <= map.cols && y <= map.rows;
  let all = 0;
  let hit = 0;
  const gaps = [];
  map.routes.forEach((route, ri) => {
    const { pts, segLen, len } = route;
    const jd = route.junction ? junctionDistance(route) : Infinity; // after the junction the stretch belongs to route 0
    let run = null;
    const close = () => { if (run && run.pts.length * B.step >= B.gapMin) gaps.push(run); run = null; };
    let start = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const l = segLen[i - 1];
      for (let s = 0; s < l; s += B.step) {
        const d = start + s;
        const x = x0 + ((x1 - x0) * s) / l;
        const y = y0 + ((y1 - y0) * s) / l;
        if (d >= jd || !inside(x, y)) { close(); continue; }
        all++;
        if (covered(list, x, y)) { hit++; close(); continue; }
        run ??= { route: ri, pts: [] };
        run.pts.push([x, y]);
        run.end = len - d;
      }
      start += l;
    }
    close();
  });
  for (const g of gaps) g.len = g.pts.length * B.step;
  return { share: all ? hit / all : 0, gaps };
}

/**
 * SL-032 map 5 (two fronts): the exit where the front broke – the one the most advanced enemy heads
 * for. Maps with one exit: always route 0.
 */
function brokenExit(state, map) {
  let best = null;
  let bestT = -1;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const t = e.pos / routeLen(map, e.route);
    if (t > bestT) { bestT = t; best = e; }
  }
  return best ? exitRoute(map, best.route) : 0;
}

/** Distance along a branch route to its junction with the main path. */
function junctionDistance(route) {
  const [jx, jy] = route.junction;
  let acc = 0;
  for (let i = 1; i < route.pts.length; i++) {
    acc += route.segLen[i - 1];
    if (route.pts[i][0] === jx && route.pts[i][1] === jy) return acc;
  }
  return Infinity;
}

/** Share of tower time with ammo in the last wave (falls back to the whole match). */
function lastSupply(state) {
  const s = ensureStats(state);
  const h = s.history;
  const e = h[h.length - 1];
  const p = h.length > 1 ? h[h.length - 2] : null;
  let tower = s.towerTime;
  let ready = s.readyTime;
  if (e && e.wave === state.wave && e.towerTime !== undefined) {
    tower = e.towerTime - (p?.towerTime ?? 0);
    ready = e.readyTime - (p?.readyTime ?? 0);
  }
  return tower > 0 ? ready / tower : 1;
}

/**
 * Why and where the front broke. Returns
 * { reason: 'none' | 'ammo' | 'range' | 'power', title, text, gate: { x, y }, empty: [tower ids], gap, cover, supply }.
 * gap = the uncovered stretch closest to the gate (or null). Texts follow GLOSSAR.md.
 */
export function breachReport(state) {
  const map = getMap(state.mapId);
  const er = brokenExit(state, map);
  const gate = gateSpot(map, er);
  const towers = state.buildings.filter((b) => def(b.type).tower);
  const empty = towers.filter((b) => b.status === 'noAmmo' || b.status === 'offline').map((b) => b.id);
  const cov = pathCoverage(state);
  const closest = (list) => list.reduce((best, g) => (!best || g.end < best.end ? g : best), null);
  const gap = closest(cov.gaps.filter((g) => exitRoute(map, g.route) === er)) ?? closest(cov.gaps);
  const supply = lastSupply(state);
  const base = { gate: { x: gate.x, y: gate.y, dx: gate.dx, dy: gate.dy, route: er }, empty, gap, cover: Math.round(cov.share * 100), supply: Math.round(supply * 100) };
  if (!towers.length) {
    return { ...base, reason: 'none', title: 'Durchbruch: kein Turm', text: 'Kein Turm stand am Pfad. Baue Armbrüste direkt am Pfad.' };
  }
  if (supply < B.supplyLow || empty.length / towers.length >= B.emptyShare) {
    return {
      ...base, reason: 'ammo', title: 'Durchbruch: leere Türme',
      text: `${empty.length} von ${towers.length} Türmen hatten keine Munition. Dein Nachschub kam nicht an. Baue mehr Werkstätten oder ein Depot am Engpass.`,
    };
  }
  if (cov.share < B.coverLow) {
    return {
      ...base, reason: 'range', title: 'Durchbruch: zu wenig Reichweite',
      text: `Deine Türme erreichen nur ${base.cover} % des Pfads. Auf der roten Strecke schießt kein Turm. Baue dort Türme.`,
    };
  }
  return {
    ...base, reason: 'power', title: 'Durchbruch: zu wenig Feuerkraft',
    text: 'Deine Türme hatten Munition und erreichen den Pfad. Die Gegner hielten aber zu viel aus. Baue Türme aus oder baue mehr Türme.',
  };
}
