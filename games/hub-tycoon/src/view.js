// Fixed picture of a level: all its airports fit on the screen, nothing to pan. Hit tests in screen pixels.
import { CONFIG } from './config.js';
import { CITY, arcPoint } from './sim/geo.js';
import { THEME } from './theme.js';

const U = CONFIG.ui;
const SAMPLES = 20;
const S = THEME.size;
const PLATE = { w: 124, h: 44 }; // room for 14 seats
const tmp = { x: 0, y: 0, angle: 0 };

/** Scale and place the world so that every airport of the level lies in the free part of the screen. */
export function fitLevel(level, w, h, pad = { top: U.hudTop, bottom: U.hudBottom, side: U.hudSide }) {
  const cities = level.cities.map(([id]) => CITY[id]);
  const xs = cities.map((c) => c.x); const ys = cities.map((c) => c.y);
  const minX = Math.min(...xs); const maxX = Math.max(...xs); const minY = Math.min(...ys); const maxY = Math.max(...ys);
  const k = Math.min((w - 2 * pad.side) / (maxX - minX), (h - pad.top - pad.bottom) / (maxY - minY), U.maxScale);
  const fit = { w, h, k, ox: w / 2 - ((minX + maxX) / 2) * k, oy: (pad.top + h - pad.bottom) / 2 - ((minY + maxY) / 2) * k, at: {}, side: {}, plates: [], chips: {} };
  for (const c of cities) fit.at[c.id] = { x: c.x * k + fit.ox, y: c.y * k + fit.oy };
  // The waiting hall stands right, left or below its airport: off the screen edge, off the others, off likely routes.
  const { plates } = fit;
  for (const c of cities) {
    const p = fit.at[c.id];
    const near = cities.filter((o) => o !== c).map((o) => fit.at[o.id])
      .sort((q, r) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(r.x - p.x, r.y - p.y));
    let best = null;
    for (const [side, dx, dy] of [[1, 1, 0], [-1, -1, 0], [0, 0, 1]]) {
      const plate = { x: side ? (side > 0 ? p.x + S.ring : p.x - S.ring - PLATE.w) : p.x - PLATE.w / 2, y: side ? p.y - 22 : p.y + S.ring + 6 };
      let cost = plate.x < 4 || plate.x + PLATE.w > w - 4 || plate.y + PLATE.h > h - (Math.abs(p.x - w / 2) < 330 ? 72 : 8) ? 20 : 0;
      near.forEach((o, i) => {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        const along = ((o.x - p.x) * dx + (o.y - p.y) * dy) / d;
        if (along > 0.7) cost += 3 / (i + 1);
        if (o.x > plate.x - 44 && o.x < plate.x + PLATE.w + 44 && o.y > plate.y - 50 && o.y < plate.y + PLATE.h + 62) cost += 4;
      });
      for (const q of plates) if (q.x < plate.x + PLATE.w && q.x + PLATE.w > plate.x && Math.abs(q.y - plate.y) < PLATE.h + 6) cost += 5;
      if (!best || cost < best.cost) best = { ...plate, side, cost };
    }
    fit.side[c.id] = best.side;
    plates.push(best);
  }
  return fit;
}

/** Where the profit of a route stands: beside its line, clear of airports, halls and other profits. */
export function chipSpot(fit, a, b) {
  const key = a + b;
  if (fit.chips[key]) return fit.chips[key];
  let best = null; let least = Infinity;
  for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) for (const side of [1, -1]) {
    onArc(fit, a, b, t, tmp);
    const x = tmp.x - Math.sin(tmp.angle) * side * 44; const y = tmp.y + Math.cos(tmp.angle) * side * 30;
    let n = Math.abs(t - 0.5) + (y > fit.h - U.hudBottom + 10 ? 2 : 0);
    for (const p of fit.plates) if (x > p.x - 44 && x < p.x + 168 && y > p.y - 18 && y < p.y + 66) n += 3;
    for (const id in fit.at) if (Math.hypot(fit.at[id].x - x, fit.at[id].y - 10 - y) < 74) n += 2;
    for (const k in fit.chips) if (Math.hypot(fit.chips[k].x - x, fit.chips[k].y - y) < 70) n += 2;
    if (n < least) { least = n; best = { x, y }; }
  }
  return (fit.chips[key] = best);
}

/** Screen point on the arc between two airports. */
export function onArc(fit, a, b, t, out = { x: 0, y: 0, angle: 0 }) {
  arcPoint(a, b, t, out);
  out.x = out.x * fit.k + fit.ox;
  out.y = out.y * fit.k + fit.oy;
  return out;
}

/** Where an aircraft is drawn. On the ground it stands beside the airport on its route, never on top of it. */
export function planeOnScreen(state, fit, plane, out) {
  const type = CONFIG.planes[plane.type];
  if (!plane.at) return null;
  if (plane.to) {
    const len = Math.hypot(fit.at[plane.at].x - fit.at[plane.to].x, fit.at[plane.at].y - fit.at[plane.to].y);
    const gap = Math.min(0.35, (S.ring + 12) / len);
    return onArc(fit, plane.at, plane.to, gap + plane.t * (1 - 2 * gap), out);
  }
  const route = state.routes.find((r) => r.id === plane.route);
  if (!route) return null;
  const other = route.a === plane.at ? route.b : route.a;
  const len = Math.hypot(fit.at[plane.at].x - fit.at[other].x, fit.at[plane.at].y - fit.at[other].y) || 1;
  // Several aircraft at one gate stand in a row.
  let row = 0;
  for (const p of state.planes) { if (p === plane) break; if (!p.to && p.at === plane.at && p.route === plane.route) row += 1; }
  onArc(fit, plane.at, other, Math.min(0.45, (S.ring + 12 + row * 30) / len), out);
  // Turn round on the ground while the doors are open.
  const full = type.ground * state.ground;
  const turn = Math.max(0, Math.min(1, (plane.wait / full - 0.35) / 0.4));
  out.angle += Math.PI * turn;
  return out;
}

export function pickCity(state, fit, x, y, maxPx = U.cityHitPx) {
  let best = null; let bestD = maxPx;
  for (const id in state.cities) {
    const d = Math.hypot(fit.at[id].x - x, fit.at[id].y - y);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best && { id: best, d: bestD };
}

export function pickPlane(state, fit, x, y) {
  let best = null; let bestD = U.planeHitPx;
  for (const plane of state.planes) {
    if (!planeOnScreen(state, fit, plane, tmp)) continue;
    const d = Math.hypot(tmp.x - x, tmp.y - y);
    if (d < bestD) { bestD = d; best = plane.id; }
  }
  return best === null ? null : { id: best, d: bestD };
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const L = dx * dx + dy * dy;
  const t = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function pickRoute(state, fit, x, y, maxPx = U.routeHitPx) {
  let best = null; let bestD = maxPx;
  for (const r of state.routes) {
    let ax = fit.at[r.a].x; let ay = fit.at[r.a].y;
    for (let i = 1; i <= SAMPLES; i++) {
      onArc(fit, r.a, r.b, i / SAMPLES, tmp);
      const d = segDist(x, y, ax, ay, tmp.x, tmp.y);
      if (d < bestD) { bestD = d; best = r.id; }
      ax = tmp.x; ay = tmp.y;
    }
  }
  return best;
}
