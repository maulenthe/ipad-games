// NK 3.0 point 4: the way to a closed fortress, piece by piece. Plays the walls on a copy of the state:
// first a wall across every road without one, then ring walls from the wall end next to the gap towards
// the next wall end around the keep, until the flood finds no way out (fortress.js). Pure, no DOM.
import { CONFIG } from '../config.js';
import { applyAction, planWallPath } from './actions.js';
import { fortress, sheltered, wayOut } from './fortress.js';
import { blockedAt, distToSegment, wallSegments } from './detour.js';
import { buildRadius, terrainOf } from './terrain.js';
import { planWallLine, snapToWallEnd, suggestWallLine } from './wall-line.js';
import { isRoadBarrier } from './rules.js';
import { isTower } from './wall-shape.js';

const F = CONFIG.walls.fortress;

/**
 * The walls still missing for a closed ring. Returns { closed, lines: [{ start, end, cost, pathId? }], cost, gap }.
 * `closed`: the ring is closed after these lines; `gap`: where it stays open if not.
 * `reach` (NK-157): 'near' bends the ring in close round the keep, 'far' out round the farms; null follows the wall ends.
 */
export function planRing(state, reach = null) {
  return plan(state, reach).result;
}

/**
 * NK-157: the rings to choose from. Plans the ring along the wall ends, close round the keep and out round the farms,
 * and keeps the cheapest (kind 'near') and the one with the most buildings inside (kind 'far'); one ring ('only') when
 * the cheapest also shelters the most. Each: the plan plus { kind, inside, total, gates }. [] when no plan closes the ring.
 */
export function ringChoices(state) {
  const plans = [null, 'near', 'far'].map(reach => {
    const { result, sim } = plan(state, reach);
    return result.closed && result.lines.length ? { ...result, ...sheltered(sim), gates: fortress(sim).walls.length } : null;
  }).filter(Boolean);
  if (!plans.length) return [];
  const near = plans.reduce((a, b) => (b.cost < a.cost || (b.cost === a.cost && b.inside > a.inside) ? b : a));
  const far = plans.reduce((a, b) => (b.inside > a.inside || (b.inside === a.inside && b.cost < a.cost) ? b : a));
  return far === near ? [{ kind: 'only', ...near }] : [{ kind: 'near', ...near }, { kind: 'far', ...far }];
}

/** The ring radius for a reach: just outside the keep's margin, or just inside the village ground. */
export function ringRadius(state, reach) {
  if (reach === 'near') return CONFIG.map.castle.radius + CONFIG.placement.castleMargin + F.reach.near;
  if (reach === 'far') return buildRadius(state) - F.reach.far;
  return null;
}

function plan(state, reach) {
  const now = fortress(state);
  if (now.closed) return { result: { closed: true, lines: [], cost: 0, gap: null }, sim: state };
  if (state.phase !== 'day') return { result: { closed: false, lines: [], cost: 0, gap: now.gap }, sim: state };
  const target = ringRadius(state, reach);
  let sim = structuredClone(state);
  sim.gold = Infinity;
  const lines = [];
  for (const path of sim.paths) {
    if (path.walls.some(w => isRoadBarrier(sim.slots[w.slot].building))) continue;
    const plan = suggestWallLine(sim, path.id, target ?? undefined);
    if (!plan.reason && build(sim, plan)) lines.push(lineOf(plan, path.id));
  }
  let left = fortress(sim);
  for (let i = 0; i < F.planSteps && !left.closed && left.gap; i++) {
    const next = closeGap(sim, left.gap, target) ?? bridgeGap(sim);
    if (!next) break;
    sim = next.sim;
    lines.push(...next.lines);
    left = fortress(sim);
  }
  return { result: { closed: left.closed, lines, cost: lines.reduce((sum, l) => sum + l.cost, 0), gap: left.closed ? null : left.gap }, sim };
}

const build = (sim, plan) => applyAction(sim, { type: 'buildWallLine', start: plan.start, end: plan.end }).ok;
const lineOf = (plan, pathId = null) => ({ start: plan.start, end: plan.end, cost: plan.cost, ...(pathId !== null && { pathId }) });

/** Ring walls from the wall end next to the gap, around the keep through the gap, to the next wall end beyond it.
 * Buildings on the way stay: the wall stops at one and goes on behind it (a house closes its own bit of the ring).
 * Tries the bends in order; returns { sim, lines } on a copy, or null. */
function closeGap(sim, gap, target) {
  const ends = wallSegments(sim.slots).filter(s => !s[4])
    .flatMap(([ax, ay, bx, by], line) => [{ x: ax, y: ay, line }, { x: bx, y: by, line }]);
  const from = nearest(ends, gap);
  const side = Math.sign(turnTo(gap, from));
  const own = ends.filter(e => e.line === from.line);
  const others = ends.filter(e => !own.some(o => Math.hypot(o.x - e.x, o.y - e.y) < F.minPiece)
    && Math.hypot(e.x - from.x, e.y - from.y) > F.minPiece);
  // The wall end beyond the gap first; then the nearest on this side, the short way round
  // (a way out that runs along a wall makes the side of the gap unclear).
  const beyond = nearest(others.filter(e => Math.sign(turnTo(gap, e)) !== side), gap);
  const near = nearest(others.filter(e => Math.sign(turnTo(gap, e)) === side), gap);
  for (const [to, through] of [[beyond, true], [near, false]]) {
    if (!to) continue;
    // Of the target wall, the end that comes first on the way round.
    const [end, turn] = ends.filter(e => e.line === to.line)
      .map(e => [e, through ? turnThrough(from, e, gap) : turnTo(from, e)])
      .reduce((a, b) => (Math.abs(b[1]) < Math.abs(a[1]) ? b : a));
    for (const bend of F.bends) {
      const trial = structuredClone(sim);
      trial.gold = Infinity;
      const lines = traceArc(trial, from, end, turn, bend, target);
      if (lines?.length) return { sim: trial, lines };
    }
  }
  return null;
}

/** When no arc stands (a walled road or a wall across the bend): one straight wall across the narrowest spot
 * of the way out, from obstacle to obstacle (walls, buildings, forest, rocks, water). Returns { sim, lines } or null. */
function bridgeGap(sim) {
  const terrain = terrainOf(sim), segments = wallSegments(sim.slots);
  const way = wayOut(sim);
  const inner = CONFIG.map.castle.radius + CONFIG.placement.castleMargin, outer = buildRadius(sim);
  const { minLength } = CONFIG.placement.wallLine;
  const spots = [];
  for (let i = F.bridgeTangent; i < way.length - F.bridgeTangent; i++) {
    const p = way[i], r = Math.hypot(p.x, p.y);
    if (r < inner || r > outer) continue;
    const a = way[i - F.bridgeTangent], b = way[i + F.bridgeTangent];
    const t = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / t, ny = (b.x - a.x) / t;
    const left = reachFree(terrain, segments, p, nx, ny), right = reachFree(terrain, segments, p, -nx, -ny);
    if (!left || !right) continue;
    // Too short for a wall: lengthen it into the wall or ground on the far side, never into a building.
    const short = Math.max(0, minLength - left.s - right.s);
    const into = left.house === right.house ? [short / 2, short / 2] : left.house ? [0, short] : [short, 0];
    const ls = left.s + into[0], rs = right.s + into[1];
    spots.push({ width: left.s + right.s, start: { x: p.x + nx * ls, y: p.y + ny * ls }, end: { x: p.x - nx * rs, y: p.y - ny * rs } });
  }
  spots.sort((a, b) => a.width - b.width);
  for (const spot of spots.slice(0, F.bridgeTries)) {
    const plan = planWallLine(sim, spot.start, spot.end);
    if (plan.reason) continue;
    const trial = structuredClone(sim);
    trial.gold = Infinity;
    if (build(trial, plan)) return { sim: trial, lines: [lineOf(plan)] };
  }
  return null;
}

/** How far from p along (nx, ny) the ground stays free: { s: the last free point before an obstacle, house: the obstacle
 * is a building }, or null beyond the reach. */
function reachFree(terrain, segments, p, nx, ny) {
  for (let s = F.bridgeStep; s <= F.bridgeReach; s += F.bridgeStep) {
    const x = p.x + nx * s, y = p.y + ny * s;
    if (!blockedAt(terrain, segments, x, y)) continue;
    return { s: s - F.bridgeStep, house: segments.some(([cx, cy, , , r]) => r && Math.hypot(x - cx, y - cy) < r) };
  }
  return null;
}

/** Walks the arc in small steps and lays walls along it on `sim`; null if one of them cannot stand.
 * With a `target` radius the arc swings to it between the wall ends (NK-157: near or far ring). */
function traceArc(sim, from, to, turn, bend, target) {
  const ra = Math.hypot(from.x, from.y), rb = Math.hypot(to.x, to.y);
  const steps = Math.max(2, Math.ceil(Math.abs(turn) * (ra + rb) / 2 / F.step));
  const clear = CONFIG.walls.buildingBlock + F.clear;
  const long = (a, b) => Math.hypot(b.x - a.x, b.y - a.y) >= CONFIG.placement.wallLine.minLength;
  const lines = [];
  let anchor = from, last = null;
  const lay = (a, b) => {
    // Past a tower or over a brook the piece stands as several walls.
    const { lines: pieces, reason } = planWallPath(sim, [a, b]);
    if (reason) return false;
    for (const plan of pieces) if (build(sim, plan)) lines.push(lineOf(plan));
    return true;
  };
  const block = CONFIG.walls.buildingBlock;
  const houses = sim.slots.filter(s => s.building && s.kind !== 'wall' && !isTower(s.building)); // a tower becomes a corner
  // planWallLine snaps both ends to wall ends nearby: test the line it will really draw.
  const hits = (a, b) => { a = snapToWallEnd(sim, a); b = snapToWallEnd(sim, b);
    return houses.some(s => distToSegment(a.x, a.y, b.x, b.y, s.x, s.y) < block); };
  const limit = buildRadius(sim) - F.step / 2;
  const floor = CONFIG.map.castle.radius + CONFIG.placement.castleMargin + F.step;
  for (let k = 1; k <= steps; k++) {
    const share = k / steps;
    const angle = Math.atan2(from.y, from.x) + turn * share;
    const base = ra + (rb - ra) * share, swing = Math.sin(Math.PI * share);
    const r = Math.max(floor, Math.min(limit, base + ((target ?? base) - base) * swing + bend * swing));
    const p = k === steps ? { x: to.x, y: to.y } : { x: Math.round(Math.cos(angle) * r), y: Math.round(Math.sin(angle) * r) };
    if (houses.some(s => Math.hypot(s.x - p.x, s.y - p.y) < clear)) {
      if (anchor && last && long(anchor, last) && !lay(anchor, last)) return null;
      anchor = null; last = null;
      continue;
    }
    if (!anchor) { anchor = p; continue; }
    // A building right at the start of the string: it closes that bit itself, start again behind it.
    if (hits(anchor, p) && !(last && long(anchor, last))) { anchor = p; last = null; continue; }
    // Split before the string leaves the arc too far: too long, or a building in the way.
    if (last && long(anchor, last) && (Math.hypot(p.x - anchor.x, p.y - anchor.y) > F.pieceLength || hits(anchor, p))) {
      if (!lay(anchor, last)) return null;
      anchor = last;
    }
    last = p;
  }
  if (anchor && last && !lay(anchor, last)) return null;
  return lines;
}

const nearest = (points, p) => points.reduce((best, q) =>
  (!best || Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best), null);

/** Signed angle around the keep from a to b that passes the gap (the long way round when the short one misses it). */
function turnThrough(a, b, gap) {
  const turn = turnTo(a, b), toGap = turnTo(a, gap);
  return Math.sign(toGap) !== Math.sign(turn) || Math.abs(toGap) > Math.abs(turn) ? turn - Math.sign(turn) * 2 * Math.PI : turn;
}

/** Signed angle around the keep from a to b, in (-π, π]. */
function turnTo(a, b) {
  let t = Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x);
  if (t > Math.PI) t -= 2 * Math.PI;
  if (t <= -Math.PI) t += 2 * Math.PI;
  return t;
}

/**
 * QA 15.12.: the wall to lay first is the one nearest the gap the goal box names; `at` is its point next to the gap
 * (for the sign). Without a gap: the first wall of the plan and its middle. Returns { line, at } or null.
 */
export function leadLine(lines, gap) {
  if (!lines.length) return null;
  const near = l => {
    if (!gap) return { x: (l.start.x + l.end.x) / 2, y: (l.start.y + l.end.y) / 2 };
    const dx = l.end.x - l.start.x, dy = l.end.y - l.start.y;
    const t = Math.max(0, Math.min(1, ((gap.x - l.start.x) * dx + (gap.y - l.start.y) * dy) / (dx * dx + dy * dy || 1)));
    return { x: l.start.x + t * dx, y: l.start.y + t * dy };
  };
  const far = l => (gap ? Math.hypot(near(l).x - gap.x, near(l).y - gap.y) : 0);
  const line = lines.reduce((best, l) => (far(l) < far(best) ? l : best), lines[0]);
  return { line, at: near(line) };
}

/** Does this planned wall line close the ring? Returns the number of gates that would shoot (0: still open). */
export function closesRing(state, line) {
  if (!line || line.reason || fortress(state).closed) return 0;
  const sim = structuredClone(state);
  sim.gold = Infinity;
  if (!build(sim, line)) return 0;
  const after = fortress(sim);
  return after.closed ? after.walls.length : 0;
}
