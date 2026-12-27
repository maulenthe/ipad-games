// A wall line crosses roads; each intersection becomes a destructible defence.
import { CONFIG } from '../config.js';
import { inspectSite } from './placement.js';
import { buildCostOf } from './rules.js';
import { buildPaths, pointOnPath } from './map.js';
import { buildRadius, farReason, terrainOf } from './terrain.js';
import { blockedAt, detourCorner, distToSegment, walkersAround, wallSegments } from './detour.js';
import { isRoadBarrier } from './rules.js';
import { TEXT } from '../texts.js';
import { bestRun, crossing, doubles, joinPoint, wetAt } from './wall-shape.js';

const W = TEXT.no.walls;
const [NO_ROAD, SPACING, ROAD_TAKEN, GATE_ROOM, TOO_SHORT, TOO_LONG, IN_WATER, NO_GOLD] = [W.noRoad, W.spacing, W.taken, W.gateRoom, W.short, W.long, W.wet, W.gold].map(w => w[0]);

// Why a drawn wall is red, in three words (the label beside the finger).
const SHORT = new Map([...Object.values(W).filter(Array.isArray), [TEXT.no.farGrows, W.far[1]]]);
export const shortReason = (reason) => SHORT.get(reason) ?? W.other[1];

/** A drawn wall costs by its length, at least one palisade. */
export function wallCost(state, length) {
  const each = buildCostOf(state, 'palisade');
  return Math.max(each, Math.ceil(each * length / CONFIG.placement.wallLine.lengthPerPalisade));
}

/** Read-only preview, including all validated road intersections and their total cost.
 * `quick` leaves out the ways around (detours, closes): the check for every finger move while drawing. */
export function planWallLine(state, start, end, quick = false) {
  const limits = CONFIG.placement.wallLine;
  if (!start || !end || ![start.x, start.y, end.x, end.y].every(Number.isFinite)) return { reason: W.over };
  const drawn = Math.hypot(end.x - start.x, end.y - start.y);
  if (drawn < limits.minLength) return { reason: TOO_SHORT };
  if (drawn > limits.maxLength + 1) return { reason: TOO_LONG };
  const run = bestRun(state, start, end);
  if (!run) return { reason: W.blocked[0] };
  ({ start, end } = roomForGate(state, run));
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length < limits.minLength) return { reason: TOO_SHORT };
  const dx = end.x - start.x, dy = end.y - start.y;
  const t = Math.max(0, Math.min(1, -(start.x * dx + start.y * dy) / (length * length)));
  if (Math.hypot(start.x + t * dx, start.y + t * dy) < CONFIG.map.castle.radius + CONFIG.placement.castleMargin) {
    return { reason: W.keep[0] };
  }
  const sites = [];
  const virtual = { ...state, slots: [...state.slots] };
  let crossed = false, blocked = null;
  for (const { pts } of state.paths) {
    let point = null;
    for (let i = 1; i < pts.length && !point; i++) point = crossing(start, end, pts[i - 1], pts[i]);
    if (!point) continue;
    crossed = true;
    const { site, reason } = inspectSite(virtual, 'palisade', point.x, point.y);
    if (!site) {
      // Too close to something: another road defence (join its end) or a building (the gate needs room) – say which.
      const wall = reason === SPACING && state.slots.some(s => s.building && s.kind === 'wall' && Math.hypot(s.x - point.x, s.y - point.y) < CONFIG.placement.spacing);
      blocked = reason === SPACING ? (wall ? ROAD_TAKEN : GATE_ROOM) : reason;
      continue;
    }
    sites.push(site);
    virtual.slots.push({ ...site, id: -sites.length, building: { type: 'palisade' } });
  }
  // Every road through the wall gets its gate. Over a road that already has a wall: join its end instead (the plan says why).
  if (crossed && blocked) return { reason: doubles(state, start, end) ? W.double[0] : blocked, roadBlocked: true };
  if (crossed && !sites.length) return { reason: NO_ROAD, roadBlocked: true };
  // Without a road the line is a ring wall: it only closes the ways around the walls on the roads.
  const ring = !sites.length;
  if (ring) {
    const reason = ringReason(state, start, end) ?? (!quick && length < CONFIG.placement.wallShape.loose && run.free.every(Boolean) && ![start, end].some(p => wetAt(terrainOf(state), p.x, p.y, CONFIG.placement.wallShape.bank + 6)) ? TOO_SHORT : null);
    if (reason) return { reason };
    sites.push({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, kind: 'wall', pathId: null, d: null, ux: dy / length, uy: -dx / length });
  }
  const cost = wallCost(state, length);
  if (state.slots.filter(slot => slot.building).length + sites.length > CONFIG.placement.maxBuildings) return { reason: W.full[0] };
  if (state.gold < cost) return { reason: NO_GOLD };
  if (ring) return { start, end, sites, cost, ring, detours: [], closes: quick ? [] : ringEffect(state, sites[0], { start, end }) };
  return { start, end, sites, cost, detours: quick ? [] : wallEffect(state, sites, { start, end }) };
}

/** Beside its gate a wall reaches at least `gateRoom` px to each side, so no corner tower stands in the gate. */
function roomForGate(state, { start, end, free }) {
  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  const ux = (end.x - start.x) / length, uy = (end.y - start.y) / length;
  const { gateRoom } = CONFIG.placement.wallShape;
  for (const { pts } of state.paths) {
    for (let i = 1; i < pts.length; i++) {
      const p = crossing(start, end, pts[i - 1], pts[i]);
      if (!p) continue;
      const grow = (q, k) => { const e = { x: p.x + ux * gateRoom * k, y: p.y + uy * gateRoom * k }; return Math.hypot(q.x - p.x, q.y - p.y) < gateRoom && !wetAt(terrainOf(state), e.x, e.y) ? e : q; };
      if (free[0]) start = grow(start, -1);
      if (free[1]) end = grow(end, 1);
    }
  }
  return { start, end };
}

/** A wall end close to a corner, a wall end or a tower joins it, so a ring closes without a gap. */
export function snapToWallEnd(state, p) {
  const { x, y } = joinPoint(state, p);
  return { x, y };
}

/** Why a ring wall cannot stand here, or null. */
function ringReason(state, start, end) {
  if (state.phase !== 'day') return W.day[0];
  const radius = buildRadius(state);
  if (Math.hypot(start.x, start.y) > radius || Math.hypot(end.x, end.y) > radius) return farReason(state);
  if (doubles(state, start, end)) return W.double[0];
  return null;
}

/** True for a ring wall: a drawn wall without a road. Enemies never attack it. */
export const isRingWall = (slot) => slot?.kind === 'wall' && slot.pathId == null;

/** A ready wall line across one road where it meets the village (the lesson's ghost wall), `front` from the keep along the road.
 * Tries the front first, then a little further out and in; returns the first valid plan, else the most telling reason (gold before road). */
export function suggestWallLine(state, pathId, front = CONFIG.placement.frontDistance) {
  const { suggestHalf, suggestSteps } = CONFIG.placement.wallLine;
  const road = state.paths[pathId];
  let best = null;
  for (const shift of suggestSteps) {
    const p = pointOnPath(road, road.length - front - shift);
    const plan = planWallLine(state, { x: p.x - p.uy * suggestHalf, y: p.y + p.ux * suggestHalf },
      { x: p.x + p.uy * suggestHalf, y: p.y - p.ux * suggestHalf });
    if (!plan.reason) return plan;
    if (!best || best.roadBlocked) best = plan;
  }
  return best;
}

/** Would tonight's attackers walk around this planned wall? */
const leaks = (state, plan) => plan.detours.some(({ pathId, detour }) => walkersAround(state, pathId, detour).length > 0);

/** The wall „sichern“ lays across a road: the suggested line, longer at either end when tonight's attackers would walk around it
 * (so the game never builds a wall it then marks as open). The shortest tight line wins; without one, the suggested line. */
export function secureWallLine(state, pathId, front = CONFIG.placement.frontDistance) {
  const base = suggestWallLine(state, pathId, front);
  if (base.reason || !leaks(state, base)) return base;
  const { suggestHalf, secureMore, maxLength } = CONFIG.placement.wallLine;
  const road = state.paths[pathId];
  const p = pointOnPath(road, road.length - front);
  const reach = [0, ...secureMore];
  const pairs = reach.flatMap(a => reach.map(b => [a, b])).filter(([a, b]) => a + b > 0 && 2 * suggestHalf + a + b <= maxLength).sort((x, y) => x[0] + x[1] - y[0] - y[1]);
  for (const [a, b] of pairs) {
    const plan = planWallLine(state, { x: p.x - p.uy * (suggestHalf + a), y: p.y + p.ux * (suggestHalf + a) },
      { x: p.x + p.uy * (suggestHalf + b), y: p.y - p.ux * (suggestHalf + b) });
    if (!plan.reason && !leaks(state, plan)) return plan;
  }
  return base;
}

/** The wall on this road that tonight's attackers walk around, with the open end they pass: { slot, end, other, corner } or null. */
export function openEnd(state, pathId) {
  const wall = state.paths[pathId].walls.find(w => isRoadBarrier(state.slots[w.slot].building) && walkersAround(state, pathId, w.detour).length);
  if (!wall) return null;
  const slot = state.slots[wall.slot];
  const h = CONFIG.walls.postHalf;
  const line = slot.wallLine ?? { start: { x: slot.x - slot.uy * h, y: slot.y + slot.ux * h }, end: { x: slot.x + slot.uy * h, y: slot.y - slot.ux * h } };
  const corner = detourCorner(slot, wall.detour);
  const far = (q) => Math.hypot(q.x - corner.x, q.y - corner.y);
  const [end, other] = far(line.start) < far(line.end) ? [line.start, line.end] : [line.end, line.start];
  return { slot: wall.slot, end, other, corner };
}

/** A ring wall that closes the open end of the wall on this road: from that end straight on, or bent, to the next forest, rock, water,
 * wall or building. The cheapest one after which nobody passes this end tonight (plan as planWallLine), or null. */
export function closeLeak(state, pathId) {
  const open = openEnd(state, pathId);
  if (!open) return null;
  const { end, other, corner } = open;
  const { minLength, maxLength, closeBends, closeInto } = CONFIG.placement.wallLine;
  const terrain = terrainOf(state);
  const segments = wallSegments(state.slots);
  const dir = Math.atan2(end.y - other.y, end.x - other.x);
  const rich = { ...state, gold: Infinity };
  let best = null;
  for (const bend of closeBends) {
    const ux = Math.cos(dir + bend), uy = Math.sin(dir + bend);
    // Past whatever stands at the wall's own end (its corner tower), then on to the next obstacle.
    const blocked = (length) => blockedAt(terrain, segments, end.x + ux * length, end.y + uy * length);
    let length = minLength;
    while (length <= CONFIG.walls.buildingBlock * 2 && blocked(length)) length += CONFIG.walls.cell / 2;
    while (length <= maxLength && !blocked(length)) length += CONFIG.walls.cell / 2;
    if (length > maxLength) continue;
    const plan = planWallLine(rich, end, { x: end.x + ux * (length + closeInto), y: end.y + uy * (length + closeInto) });
    if (plan.reason || !plan.ring) continue;
    const after = plan.closes.find(c => c.slot === open.slot)?.detour;
    const passes = after && walkersAround(state, pathId, after).length > 0 && Math.hypot(detourCorner(state.slots[open.slot], after).x - corner.x, detourCorner(state.slots[open.slot], after).y - corner.y) < CONFIG.walls.cell * 3;
    if (!passes && (!best || plan.cost < best.cost)) best = plan;
  }
  return best;
}

/** What planned road defences do to the attackers: the way around them per road ({ pathId, detour }).
 * `line` is the drawn wall ({ start, end }) or null for a single palisade. */
export function wallEffect(state, sites, line = null) {
  const slots = [...state.slots];
  const parts = sites.map((site, i) => slots.length + i);
  sites.forEach((site, i) => {
    slots[parts[i]] = { ...site, id: parts[i], building: { type: 'palisade' }, ...(line && { wallLine: { ...line, parts } }) };
  });
  const detours = [];
  for (const path of buildPaths(terrainOf(state), slots, parts)) {
    for (const wall of path.walls) if (parts.includes(wall.slot)) detours.push({ pathId: path.id, detour: wall.detour });
  }
  return detours;
}

/** What a new building at `site` does to the ways around today's walls: only ways it stands on can change.
 * Returns [{ pathId, before, detour }] with the way before and after (detour null: no way around any more). */
export function buildingEffect(state, type, site) {
  if (CONFIG.buildings[type].slot === 'wall') return [];
  const reach = CONFIG.walls.buildingBlock + CONFIG.walls.cell;
  const touched = [];
  for (const path of state.paths) {
    for (const wall of path.walls) {
      const pts = wall.detour?.pts ?? [];
      for (let i = 1; i < pts.length; i++) {
        if (distToSegment(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, site.x, site.y) < reach) {
          touched.push({ pathId: path.id, slot: wall.slot, before: wall.detour });
          break;
        }
      }
    }
  }
  return regrow(state, touched, { ...site, building: { type } });
}

/** What a ring wall does to the ways around today's walls (same shape as buildingEffect). */
export function ringEffect(state, site, line) {
  const touched = state.paths.flatMap(path => path.walls.filter(wall => wall.detour)
    .map(wall => ({ pathId: path.id, slot: wall.slot, before: wall.detour })));
  const id = state.slots.length;
  return regrow(state, touched, { ...site, building: { type: 'palisade' }, wallLine: { ...line, parts: [id] } });
}

/** The touched ways again with one more slot in the village. */
function regrow(state, touched, extra) {
  if (!touched.length) return [];
  const slots = [...state.slots, { ...extra, id: state.slots.length }];
  const paths = buildPaths(terrainOf(state), slots, touched.map(t => t.slot));
  return touched.map(({ pathId, slot, before }) =>
    ({ pathId, slot, before, detour: paths[pathId].walls.find(w => w.slot === slot).detour }));
}
