// A wall line crosses roads; each intersection becomes a destructible defence.
import { CONFIG } from '../config.js';
import { inspectSite } from './placement.js';
import { buildCostOf } from './rules.js';
import { buildPaths, pointOnPath } from './map.js';
import { buildRadius, farReason, terrainOf } from './terrain.js';
import { distToSegment } from './detour.js';

function cross(a, b) { return a.x * b.y - a.y * b.x; }
export function intersection(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
  const det = cross(r, s);
  if (Math.abs(det) < 1e-8) return null;
  const ca = { x: c.x - a.x, y: c.y - a.y };
  const t = cross(ca, s) / det, u = cross(ca, r) / det;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: a.x + t * r.x, y: a.y + t * r.y };
}

const NO_ROAD = 'Die Mauer muss eine freie Straße in deinem Dorf kreuzen.';
const SPACING = 'Halte Abstand zu anderen Gebäuden.';
const ROAD_TAKEN = 'Hier steht schon etwas an der Straße. Ziehe die Mauer bis an das Ende der anderen Mauer.';
const GATE_ROOM = 'Ein Gebäude steht zu nah an der Straße. Das Tor in der Mauer braucht Platz.';
const TOO_SHORT = 'Die Mauer ist zu kurz. Ziehe weiter.';
const TOO_LONG = 'Die Mauer ist zu lang. Halte kurz an für eine Ecke.';
const NO_GOLD = 'Nicht genug Gold für diesen Mauerzug.';

// Why a drawn wall is red, in three words (the label beside the finger).
const SHORT = new Map([[NO_ROAD, 'Straße nicht frei'], [SPACING, 'Gebäude zu nah'], [ROAD_TAKEN, 'Straße schon gesperrt'], [GATE_ROOM, 'Tor braucht Platz'],
  [TOO_SHORT, 'Noch zu kurz'], [TOO_LONG, 'Mauer zu lang'], [NO_GOLD, 'Zu wenig Gold'], ['Halte Abstand zur Burg.', 'Burg zu nah'],
  ['Baue am Tag.', 'Nur am Tag'], ['Ein Gebäude steht im Weg.', 'Gebäude im Weg'], ['Hier steht schon eine Mauer.', 'Hier steht Mauer'],
  ['Dein Dorf hat die Baugrenze erreicht.', 'Baugrenze ist erreicht']]);
export const shortReason = (reason) => SHORT.get(reason) ?? (reason.startsWith('Baue näher') ? 'Zu weit draußen' : 'Hier nicht möglich');

/** A drawn wall costs by its length, at least one palisade. */
export function wallCost(state, length) {
  const each = buildCostOf(state, 'palisade');
  return Math.max(each, Math.ceil(each * length / CONFIG.placement.wallLine.lengthPerPalisade));
}

/** Read-only preview, including all validated road intersections and their total cost.
 * `quick` leaves out the ways around (detours, closes): the check for every finger move while drawing. */
export function planWallLine(state, start, end, quick = false) {
  const limits = CONFIG.placement.wallLine;
  if (!start || !end || ![start.x, start.y, end.x, end.y].every(Number.isFinite)) return { reason: 'Ziehe eine Mauer über eine Straße.' };
  start = snapToWallEnd(state, start); end = snapToWallEnd(state, end);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length < limits.minLength) return { reason: TOO_SHORT };
  if (length > limits.maxLength) return { reason: TOO_LONG };
  const dx = end.x - start.x, dy = end.y - start.y;
  const t = Math.max(0, Math.min(1, -(start.x * dx + start.y * dy) / (length * length)));
  if (Math.hypot(start.x + t * dx, start.y + t * dy) < CONFIG.map.castle.radius + CONFIG.placement.castleMargin) {
    return { reason: 'Halte Abstand zur Burg.' };
  }
  const sites = [];
  const virtual = { ...state, slots: [...state.slots] };
  let crossed = false, blocked = null;
  for (const { pts } of state.paths) {
    let point = null;
    for (let i = 1; i < pts.length && !point; i++) point = intersection(start, end, pts[i - 1], pts[i]);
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
  // Over a road that already has a wall: join its end instead (the plan says why).
  if (crossed && !sites.length) return { reason: blocked ?? NO_ROAD, roadBlocked: true };
  // Without a road the line is a ring wall: it only closes the ways around the walls on the roads.
  const ring = !sites.length;
  if (ring) {
    const reason = ringReason(state, start, end);
    if (reason) return { reason };
    sites.push({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, kind: 'wall', pathId: null, d: null, ux: dy / length, uy: -dx / length });
  }
  const cost = wallCost(state, length);
  if (state.slots.filter(slot => slot.building).length + sites.length > CONFIG.placement.maxBuildings) return { reason: 'Dein Dorf hat die Baugrenze erreicht.' };
  if (state.gold < cost) return { reason: NO_GOLD };
  if (ring) return { start, end, sites, cost, ring, detours: [], closes: quick ? [] : ringEffect(state, sites[0], { start, end }) };
  return { start, end, sites, cost, detours: quick ? [] : wallEffect(state, sites, { start, end }) };
}

/** A wall end close to the end of a drawn wall joins it, so a ring closes without a gap. */
export function snapToWallEnd(state, p) {
  let best = p, reach = CONFIG.placement.wallLine.snap;
  for (const slot of state.slots) {
    if (!slot.building || !slot.wallLine) continue;
    for (const q of [slot.wallLine.start, slot.wallLine.end]) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < reach) { reach = d; best = { x: q.x, y: q.y }; }
    }
  }
  return best;
}

/** Why a ring wall cannot stand here, or null. */
function ringReason(state, start, end) {
  if (state.phase !== 'day') return 'Baue am Tag.';
  const radius = buildRadius(state);
  if (Math.hypot(start.x, start.y) > radius || Math.hypot(end.x, end.y) > radius) return farReason(state);
  const block = CONFIG.walls.buildingBlock;
  if (state.slots.some(s => s.building && s.kind !== 'wall' && distToSegment(start.x, start.y, end.x, end.y, s.x, s.y) < block)) {
    return 'Ein Gebäude steht im Weg.';
  }
  // A ring wall on top of a drawn wall would only cost gold twice.
  const t = CONFIG.walls.thickness;
  const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  if (state.slots.some(({ building, wallLine: l }) => building && l
    && [start, mid, end].every(p => distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, p.x, p.y) < t))) {
    return 'Hier steht schon eine Mauer.';
  }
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

/** A wall line grows as one: upgrades and refits act on every part at the same stage (the slot alone outside a line). */
export function lineMates(state, slot) {
  const { type, level, path } = slot.building;
  return (slot.wallLine?.parts ?? [slot.id]).map(id => state.slots[id])
    .filter(s => s?.building?.type === type && s.building.level === level && s.building.path === path);
}

/** Why a wall line cannot grow now, or null: every part must stand. */
export function lineReason(state, slot) {
  if (isRingWall(slot)) return 'Die Ringmauer wächst mit deinen Mauern an den Straßen.';
  return (slot.wallLine?.parts ?? []).some(id => state.slots[id]?.building?.ruined)
    ? 'Baue zuerst die Ruinen in diesem Mauerzug wieder auf.' : null;
}
