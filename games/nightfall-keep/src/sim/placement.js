import { CONFIG } from '../config.js';
import { roadNear, pointOnPath } from './map.js';
import { distToSegment } from './detour.js';
import { buildRadius, checkGround, farReason, terrainOf } from './terrain.js';
import { isTower, wallLines, wallNodes, wetAt } from './wall-shape.js';

const P = CONFIG.placement;
const S = P.wallShape;
const NEAR_WALL = 'Zu nah an der Mauer.';

/** The keep's building ground, as large as the Festung from the first day: nothing else stands where the castle will rise
 * (its yard, and the strip behind it that its high tower covers). */
export function inCourt(x, y) {
  const { cy, rx, ry, spire } = P.court;
  return (x / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 || (Math.abs(x) < spire.half && y < 0 && y > spire.top);
}

/** Why a building cannot stand exactly at (x, y), or null. */
function standReason(state, type, x, y, ignoreId, onWall = false) {
  const terrain = terrainOf(state);
  const ground = checkGround(state, terrain, type, x, y);
  if (ground) return ground;
  if (Math.hypot(x, y) > buildRadius(state)) return farReason(state);
  if (inCourt(x, y)) return 'Hier wächst die Burg.';
  if (state.slots.some(s => s.id !== ignoreId && s.building && !(s.kind === 'wall' && s.pathId == null) && Math.hypot(x - s.x, y - s.y) < P.spacing)) {
    return 'Halte Abstand zu anderen Gebäuden.';
  }
  if (isTower({ type }) && state.slots.some(s => s.id !== ignoreId && isTower(s.building) && Math.hypot(x - s.x, y - s.y) < P.towerSpacing)) {
    return 'Zu nah am nächsten Turm.';
  }
  if (!onWall && wallLines(state.slots).some(l => distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, x, y) < S.houseGap - 0.5)) return NEAR_WALL;
  return null;
}

/** A tower near a wall corner or end takes that corner; near the middle of a wall it stands in the wall. */
function towerSpot(state, x, y) {
  let best = null, bestD = S.toCorner;
  for (const n of wallNodes(state.slots)) { const d = Math.hypot(n.x - x, n.y - y); if (d < bestD) { bestD = d; best = n; } }
  if (best) return { x: best.x, y: best.y };
  for (const { start: a, end: b } of wallLines(state.slots)) {
    const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len2));
    const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    const d = Math.hypot(q.x - x, q.y - y);
    if (d < S.houseGap && d < bestD) { bestD = d; best = q; }
  }
  return best;
}

/** Pushes a house off a wall it would touch. */
function offWall(state, x, y) {
  for (const { start: a, end: b } of wallLines(state.slots)) {
    if (distToSegment(a.x, a.y, b.x, b.y, x, y) >= S.houseGap) continue;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
    const side = (x - a.x) * nx + (y - a.y) * ny;
    const push = (side < 0 ? -1 : 1) * S.houseGap - side;
    return { x: x + nx * push, y: y + ny * push };
  }
  return null;
}

/** A house in the way of a new wall from a to b steps aside to `houseGap`: its new place, or null when it cannot. */
export function stepAside(state, slot, a, b) {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
  const off = (slot.x - a.x) * nx + (slot.y - a.y) * ny;
  const inward = Math.sign(-a.x * nx - a.y * ny) || 1; // a house on the line goes to the keep's side
  for (const side of Math.abs(off) < 8 ? [inward, -inward] : [Math.sign(off), -Math.sign(off)]) {
    const push = side * S.houseGap - off;
    if (Math.abs(push) > S.maxPush) continue;
    const x = slot.x + nx * push, y = slot.y + ny * push;
    if (!standReason(state, slot.building.type, x, y, slot.id)) return { x, y };
  }
  return null;
}

/** Houses form lanes: along a road they stand in a row at its side, elsewhere in line with the nearest house. */
export function rowSpots(state, x, y, ignoreId = null) {
  const R = P.rows;
  const spots = [];
  const road = roadNear(state.paths, x, y, R.reach);
  if (road) {
    const side = Math.sign((x - road.x) * -road.uy + (y - road.y) * road.ux) || 1;
    const path = state.paths[road.pathId];
    const back = path.length - road.d; // rows count from the keep, so both sides of the lane line up
    for (const k of [Math.round(back / R.step), Math.floor(back / R.step), Math.ceil(back / R.step)]) {
      const p = pointOnPath(path, path.length - k * R.step);
      spots.push({ x: p.x - p.uy * R.roadside * side, y: p.y + p.ux * R.roadside * side });
    }
  }
  let near = null, nearD = R.reach * 1.5;
  for (const s of state.slots) {
    if (!s.building || s.id === ignoreId || !R.types.includes(s.building.type)) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < nearD) { nearD = d; near = s; }
  }
  if (near) spots.push({ x: near.x + Math.round((x - near.x) / R.step) * R.step, y: near.y + Math.round((y - near.y) / R.deep) * R.deep });
  return spots.filter(p => Math.hypot(p.x - x, p.y - y) <= R.pull).map(p => ({ x: Math.round(p.x), y: Math.round(p.y) }));
}

/** Where a building of this type may stand near (x, y): { site } or { reason } for the player. The site falls into place:
 * gates onto their road, towers onto wall corners, houses into rows. */
export function inspectSite(state, type, x, y, ignoreId = null) {
  if (state.phase !== 'day') return { reason: 'Baue am Tag.' };
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Object.hasOwn(CONFIG.buildings, type)) {
    return { reason: 'Wähle einen Ort auf der Karte.' };
  }
  const kind = CONFIG.buildings[type].slot;
  if (kind === 'wall') return gateSite(state, x, y, ignoreId);
  const spots = [];
  let onWall = null;
  if (isTower({ type })) { onWall = towerSpot(state, x, y); if (onWall) spots.push(onWall); }
  else if (P.rows.types.includes(type)) spots.push(...rowSpots(state, x, y, ignoreId));
  spots.push({ x, y });
  const off = offWall(state, x, y);
  if (off) spots.push(off);
  let reason = null;
  for (const p of spots) {
    const why = standReason(state, type, p.x, p.y, ignoreId, p === onWall);
    if (!why) return { site: { x: p.x, y: p.y, kind } };
    if (reason === null || (p.x === x && p.y === y)) reason = why;
  }
  return { reason };
}

/** Road defences snap onto the nearest road so they block travel; a gate stands on dry ground. */
function gateSite(state, x, y, ignoreId) {
  const point = roadNear(state.paths, x, y, P.wallSnap);
  if (!point) return { reason: 'Tippe näher an eine Straße.' };
  if (Math.hypot(point.x, point.y) > buildRadius(state)) return { reason: farReason(state) };
  if (Math.hypot(point.x, point.y) < CONFIG.map.castle.radius + P.castleMargin) return { reason: 'Halte Abstand zur Burg.' };
  if (wetAt(terrainOf(state), point.x, point.y, S.gateBank - 4)) return { reason: 'Das Tor steht nicht im Wasser.' };
  if (state.slots.some(s => s.id !== ignoreId && s.building && !(s.kind === 'wall' && s.pathId == null)
    && Math.hypot(point.x - s.x, point.y - s.y) < P.spacing)) return { reason: 'Halte Abstand zu anderen Gebäuden.' };
  return { site: { ...point, kind: 'wall' } };
}
