// Fixed picture of a level: all its airports fit on the screen, nothing to pan. Hit tests in screen pixels.
import { CONFIG } from './config.js';
import { CITY } from './sim/geo.js';
import { groundTime } from './sim/state.js';
import { THEME } from './theme.js';
import { TEXT } from './texts.js';

const U = CONFIG.ui;
const M = CONFIG.map;
const S = THEME.size;
const SAMPLES = 20;
const TAU = Math.PI * 2;
const REACH = S.band + S.bandWidth / 2; // radius of an airport whose hall is full
const GATE = REACH + 13; // aircraft on the ground stand outside of it
const SHORT = 10; // a route with less free line than this between two full halls is short
const CHIP = 72; // half the width of a profit tag ("Woche +12 Tsd. €")
const other = { x: 0, y: 0, angle: 0 };
const POP = REACH + 36; // how far from the middle of an airport the "+3" of a landing stands
const tmp = { x: 0, y: 0, angle: 0 };

/** Radius on which the travellers stand: a bigger hall is a bigger circle – as big as the neighbours of the tightest level allow. */
export const bandRadius = (hall) => Math.min(64, Math.max(S.band, hall * 2.85));

/** The biggest hall an airport of this level can reach: every "bigger halls" reward of its first five weekends, and both terminals. */
export function maxHall(level) {
  let hall = CONFIG.airport.hall + (level.build ? CONFIG.build.terminal.hall * CONFIG.build.terminal.max : 0);
  for (let week = 0; week < 5; week++) if (level.weekends[Math.min(week, level.weekends.length - 1)].includes('hall')) hall += CONFIG.perks.hall.hall;
  return hall;
}
/** Outer edge of a full airport with this hall, from its middle. */
export const reachOf = (hall) => bandRadius(hall) + S.bandWidth / 2;

/**
 * Part of the painting that shows every airport of the level in the free part of the screen.
 * The bars at the top and the bottom never lie on an airport: the pad keeps room for the biggest hall of the level.
 */
export function fitLevel(level, w, h) {
  const room = U.hudBar + reachOf(maxHall(level));
  const pad = { top: room, bottom: room, side: U.hudSide };
  const foot = level.shop ? 110 + level.shop.length * 155 : 170; // half the width of the bar at the bottom: hangar, and the shop of the level
  const cities = level.cities.map(([id]) => CITY[id]);
  const xs = cities.map((c) => c.at[0]); const ys = cities.map((c) => c.at[1]);
  const minX = Math.min(...xs); const maxX = Math.max(...xs); const minY = Math.min(...ys); const maxY = Math.max(...ys);
  const k = Math.max(w / M.w, h / M.h, Math.min((w - 2 * pad.side) / (maxX - minX), (h - pad.top - pad.bottom) / (maxY - minY), U.maxScale));
  // The painting always covers the screen.
  const hold = (o, size, all) => Math.min(0, Math.max(size - all * k, o));
  const fit = { w, h, k, room, ox: hold(w / 2 - ((minX + maxX) / 2) * k, w, M.w), oy: hold((pad.top + h - pad.bottom) / 2 - ((minY + maxY) / 2) * k, h, M.h),
    at: {}, name: {}, near: {}, arcs: {}, chips: {}, midX: 0, midY: 0 };
  for (const c of cities) {
    const p = (fit.at[c.id] = { x: c.at[0] * k + fit.ox, y: c.at[1] * k + fit.oy });
    fit.midX += p.x / cities.length; fit.midY += p.y / cities.length;
  }
  // The name stands above, below or beside its airport: off the screen edge, off the others, off likely routes.
  const taken = [];
  for (const c of cities) {
    const p = fit.at[c.id];
    const width = TEXT.city[c.id].length * 9.4;
    const near = cities.filter((o) => o !== c).map((o) => fit.at[o.id])
      .sort((q, r) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(r.x - p.x, r.y - p.y));
    // The nearest airport, if so close that two full halls leave less than SHORT px of their route free.
    const next = cities.find((o) => fit.at[o.id] === near[0]);
    if (Math.hypot(near[0].x - p.x, near[0].y - p.y) < 2 * reachOf(maxHall(level)) + SHORT) fit.near[c.id] = next.id;
    let best = null;
    for (const [dx, dy, extra] of [[0, -1, 0], [0, 1, 0.2], [1, 0, 0.6], [-1, 0, 0.6]]) {
      const box = { x: p.x + dx * (REACH + 8 + width / 2), y: p.y + dy * (REACH + 14), r: width / 2 };
      let cost = extra;
      if (box.x - box.r < 8 || box.x + box.r > w - 8 || box.y > h - 16 || (box.y > h - 104 && Math.abs(box.x - w / 2) < foot + box.r) || box.y < 104) cost += 9;
      near.forEach((o, i) => {
        if (((o.x - p.x) * dx + (o.y - p.y) * dy) / Math.hypot(o.x - p.x, o.y - p.y) > 0.75) cost += 2 / (i + 1);
        if (Math.abs(o.x - box.x) < REACH + box.r && Math.abs(o.y - box.y) < REACH + 12) cost += 6;
      });
      for (const q of taken) if (Math.abs(q.x - box.x) < q.r + box.r + 6 && Math.abs(q.y - box.y) < 26) cost += 6;
      if (!best || cost < best.cost) best = { ...box, dx, dy, cost };
    }
    fit.name[c.id] = best;
    taken.push(best);
  }
  // Where the flag of a crowd stands: above its airport, or below or beside it when a neighbour is in the way.
  fit.flag = {};
  const half = (((TEXT.rush[level.id] || '').length + 4) * 10.5 + 30) / 2; // with its count: "Messe +7"
  for (const c of cities) {
    const p = fit.at[c.id]; const name = fit.name[c.id];
    let best = null;
    for (const [dx, dy, extra] of [[0, -1, 0], [0, 1, 0.3], [1, 0, 0.4], [-1, 0, 0.4], [1, -0.5, 0.6], [-1, -0.5, 0.6], [1, 0.5, 0.7], [-1, 0.5, 0.7]]) {
      const own = dx === name.dx && dy === name.dy; // beyond its own name
      const far = dx ? REACH + 16 + half : REACH + 36 + (own ? 30 : 0);
      const x = p.x + dx * far; const y = p.y + dy * far;
      let cost = extra + (own && dx ? 9 : 0);
      if (x - half < 8 || x + half > w - 8 || y < 104 || y > h - 104) cost += 9;
      for (const o of cities) {
        const q = fit.at[o.id]; const n = fit.name[o.id];
        if (!(o === c && own) && Math.abs(n.x - x) < n.r + half + 4 && Math.abs(n.y - y) < 28) cost += 3;
        if (o === c) continue;
        if (((q.x - p.x) * dx + (q.y - p.y) * dy) / Math.hypot(q.x - p.x, q.y - p.y) / Math.hypot(dx, dy) > 0.8) cost += 0.5;
        if (Math.abs(q.x - x) < REACH + half + 4 && Math.abs(q.y - y) < REACH + 20) cost += 6;
      }
      if (!best || cost < best.cost) best = { dx, dy, own, half, cost, x, y };
    }
    fit.flag[c.id] = best;
  }
  // Where "+3" rises after a landing: away from the name, and clear of the neighbours, their names, their red numbers and the flags.
  fit.pop = {};
  for (const c of cities) {
    const p = fit.at[c.id]; const name = fit.name[c.id];
    let best = null;
    for (const [dx, dy] of [[-name.dx, -name.dy], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
      if (dx === name.dx && dy === name.dy) continue;
      const x = p.x + dx * POP; const y = p.y + dy * POP;
      let cost = dx === -name.dx && dy === -name.dy ? 0 : dx && dy ? 0.3 : 0.2;
      if (x < 40 || x > w - 40 || y < 104 || y > h - 104) cost += 9;
      for (const o of cities) {
        const q = fit.at[o.id]; const n = fit.name[o.id];
        // Towards a neighbour a route is likely, and aircraft stand there.
        if (o !== c && ((q.x - p.x) * dx + (q.y - p.y) * dy) / Math.hypot(q.x - p.x, q.y - p.y) > 0.8) cost += 0.5;
        if (o !== c && Math.hypot(q.x - x, q.y - y) < REACH + 34) cost += 3;
        if (Math.hypot(q.x + REACH * 0.86 - x, q.y + REACH * 0.86 - y) < 44) cost += 3; // the red "+2" of an airport, also its own
        if (Math.abs(n.x - x) < n.r + 26 && Math.abs(n.y - y) < 24) cost += 2;
        const f = fit.flag[o.id]; // a flag, also its own: "+3" never rises into it
        if (Math.abs(f.x - x) < f.half + 24 && Math.abs(f.y - y) < 34) cost += 5;
      }
      if (!best || cost < best.cost) best = { dx, dy, cost };
    }
    fit.pop[c.id] = best;
  }
  return fit;
}

/** The curve between two airports, always the same one: it swings outwards and clear of the other airports. */
function arcOf(fit, a, b) {
  const key = a < b ? a + b : b + a;
  if (fit.arcs[key]) return fit.arcs[key];
  const P = fit.at[a < b ? a : b]; const Q = fit.at[a < b ? b : a];
  const mx = (P.x + Q.x) / 2; const my = (P.y + Q.y) / 2;
  let best = null;
  for (const bend of [0.3, -0.3, 0.16, -0.16, 0.44, -0.44]) {
    const cx = mx - (Q.y - P.y) * bend; const cy = my + (Q.x - P.x) * bend;
    const out = (cx - mx) * (mx - fit.midX) + (cy - my) * (my - fit.midY) > 0;
    let cost = (out ? 0 : 1) + Math.abs(Math.abs(bend) - 0.3) * 3;
    for (let t = 0.1; t < 0.95; t += 0.1) {
      const x = (1 - t) ** 2 * P.x + 2 * t * (1 - t) * cx + t * t * Q.x; const y = (1 - t) ** 2 * P.y + 2 * t * (1 - t) * cy + t * t * Q.y;
      if (x < 24 || x > fit.w - 24 || y < 96 || y > fit.h - 96) cost += 1;
      for (const id in fit.at) if (id !== a && id !== b && Math.hypot(fit.at[id].x - x, fit.at[id].y - y) < REACH + 6) cost += 2;
    }
    if (!best || cost < best.cost) best = { cx, cy, cost };
  }
  return (fit.arcs[key] = best);
}

/** Point and heading on the way from `a` to `b` at t in [0, 1]. */
export function onArc(fit, a, b, t, out = { x: 0, y: 0, angle: 0 }) {
  const P = fit.at[a]; const Q = fit.at[b]; const { cx, cy } = arcOf(fit, a, b);
  const u = 1 - t;
  out.x = u * u * P.x + 2 * u * t * cx + t * t * Q.x;
  out.y = u * u * P.y + 2 * u * t * cy + t * t * Q.y;
  out.angle = Math.atan2(u * (cy - P.y) + t * (Q.y - cy), u * (cx - P.x) + t * (Q.x - cx));
  return out;
}
/** The same curve as a canvas path. */
export function traceArc(ctx, fit, a, b, dx = 0, dy = 0) {
  const { cx, cy } = arcOf(fit, a, b);
  ctx.beginPath();
  ctx.moveTo(fit.at[a].x + dx, fit.at[a].y + dy);
  ctx.quadraticCurveTo(cx + dx, cy + dy, fit.at[b].x + dx, fit.at[b].y + dy);
}

/** Direction in which the first traveller stands: away from the name. */
export const bandStart = (fit, id) => Math.atan2(-fit.name[id].dy, -fit.name[id].dx);
const GROUP = CONFIG.airport.group;
const GAP = 0.7; // space between two groups, in seats
/** Angle from one seat to the next. */
export const seatStep = (hall, gap = 0) => (TAU - gap) / (hall + (hall > GROUP ? Math.ceil(hall / GROUP) * GAP : 0));
/** Angle of seat i. Travellers stand in groups of five, so a glance counts them; the first group stands opposite the name, the next ones follow clockwise. */
export const seatAngle = (start, i, hall, gap = 0) => start + (i + Math.floor(i / GROUP) * GAP - (Math.min(GROUP, hall) - 1) / 2) * seatStep(hall, gap);

/**
 * A short route to the nearest airport would lie under two full circles: there the circle stays open towards the route.
 * Returns the width of the opening (radians, 0 = closed circle) and writes where the first group stands, right behind it.
 */
const open = { start: 0, gap: 0 };
export function bandOpen(state, fit, id, hall) {
  const to = fit.near[id];
  open.gap = 0; open.start = bandStart(fit, id);
  if (!to || !state.routes.some((r) => (r.a === id && r.b === to) || (r.b === id && r.a === to))) return open;
  const p = fit.at[id]; const q = fit.at[to]; const R = bandRadius(hall);
  onArc(fit, id, to, Math.min(0.5, R / Math.hypot(q.x - p.x, q.y - p.y)), tmp);
  open.gap = S.band / R; // about 36 px: the line with its rim, and paper that ends round
  open.start = Math.atan2(tmp.y - p.y, tmp.x - p.x) + open.gap / 2 + (Math.min(GROUP, hall) / 2) * seatStep(hall, open.gap);
  return open;
}

/** Where the profit of a route stands: beside its line, clear of airports, names and other profits. */
export function chipSpot(fit, a, b, routes = []) {
  const key = a + b;
  if (fit.chips[key]) return fit.chips[key];
  let best = null; let least = Infinity;
  for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) for (const side of [1, -1]) {
    onArc(fit, a, b, t, tmp);
    // far enough from the line that an aircraft flies past the sign, not over it
    const x = tmp.x - Math.sin(tmp.angle) * side * 62; const y = tmp.y + Math.cos(tmp.angle) * side * 42;
    let n = Math.abs(t - 0.5) + (y > fit.h - 104 || y < 104 || x < CHIP + 8 || x > fit.w - CHIP - 8 ? 2 : 0);
    for (const id in fit.at) {
      if (Math.abs(fit.at[id].x - x) < REACH + CHIP + 4 && Math.abs(fit.at[id].y - y) < REACH + 18) n += 2;
      const q = fit.name[id];
      if (Math.abs(q.x - x) < q.r + CHIP + 4 && Math.abs(q.y - y) < 28) n += 2;
      // A full hall pushes its name outwards, and a crowd raises its flag: the sign keeps clear of both places.
      if (Math.abs(q.x + q.dx * 30 - x) < q.r + CHIP + 4 && Math.abs(q.y + q.dy * 30 - y) < 28) n += 1;
      const f = fit.flag[id];
      if (Math.abs(f.x - x) < f.half + CHIP + 4 && Math.abs(f.y - y) < 32) n += 1.5;
    }
    // Never on the line of another route: there it would read as that route's sign.
    for (const r of routes) {
      if ((r.a === a && r.b === b) || (r.a === b && r.b === a)) continue;
      for (const u of [0.2, 0.35, 0.5, 0.65, 0.8]) { onArc(fit, r.a, r.b, u, other); if (Math.abs(other.x - x) < CHIP + 6 && Math.abs(other.y - y) < 24) { n += 1.5; break; } }
    }
    for (const k in fit.chips) if (Math.abs(fit.chips[k].x - x) < CHIP * 2 + 6 && Math.abs(fit.chips[k].y - y) < 34) n += 2;
    if (n < least) { least = n; best = { x, y }; }
  }
  return (fit.chips[key] = best);
}

/** Where an aircraft is drawn. On the ground it stands beside the airport on its route, never on top of it. */
export function planeOnScreen(state, fit, plane, out) {
  if (!plane.at) return null;
  if (plane.to) {
    const len = Math.hypot(fit.at[plane.at].x - fit.at[plane.to].x, fit.at[plane.at].y - fit.at[plane.to].y);
    const gap = Math.min(0.33, GATE / len);
    return onArc(fit, plane.at, plane.to, gap + plane.t * (1 - 2 * gap), out);
  }
  const route = state.routes.find((r) => r.id === plane.route);
  if (!route) return null;
  const other = route.a === plane.at ? route.b : route.a;
  const len = Math.hypot(fit.at[plane.at].x - fit.at[other].x, fit.at[plane.at].y - fit.at[other].y) || 1;
  // Several aircraft at one gate stand in a row.
  let row = 0;
  for (const p of state.planes) { if (p === plane) break; if (!p.to && p.at === plane.at && p.route === plane.route) row += 1; }
  onArc(fit, plane.at, other, Math.min(0.48, (GATE + row * 27) / len), out);
  // Turn round on the ground while the doors are open.
  const full = groundTime(state, plane);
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
