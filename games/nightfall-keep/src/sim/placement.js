import { CONFIG } from '../config.js';
import { roadNear, pointOnPath } from './map.js';
import { distToSegment } from './detour.js';
import { buildRadius, checkGround, farReason, siteBonus, terrainOf } from './terrain.js';
import { isTower, wallLines, wallNodes, wetAt } from './wall-shape.js';
import { TEXT } from '../texts.js';

const P = CONFIG.placement;
const S = P.wallShape;
const NEAR_WALL = TEXT.no.nearWall;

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
  if (inCourt(x, y)) return TEXT.no.court;
  if (state.slots.some(s => s.id !== ignoreId && s.building && !(s.kind === 'wall' && s.pathId == null) && Math.hypot(x - s.x, y - s.y) < P.spacing)) {
    return TEXT.no.spacing;
  }
  if (isTower({ type }) && state.slots.some(s => s.id !== ignoreId && isTower(s.building) && Math.hypot(x - s.x, y - s.y) < P.towerSpacing)) {
    return TEXT.no.towerSpacing;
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
  if (state.phase !== 'day') return { reason: TEXT.no.byDay };
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Object.hasOwn(CONFIG.buildings, type)) {
    return { reason: TEXT.no.nowhere };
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
  if (!point) return { reason: TEXT.no.nearRoad };
  if (Math.hypot(point.x, point.y) > buildRadius(state)) return { reason: farReason(state) };
  if (Math.hypot(point.x, point.y) < CONFIG.map.castle.radius + P.castleMargin) return { reason: TEXT.no.keepNear };
  if (wetAt(terrainOf(state), point.x, point.y, S.gateBank - 4)) return { reason: TEXT.no.gateWet };
  if (state.slots.some(s => s.id !== ignoreId && s.building && !(s.kind === 'wall' && s.pathId == null)
    && Math.hypot(point.x - s.x, point.y - s.y) < P.spacing)) return { reason: TEXT.no.spacing };
  return { site: { ...point, kind: 'wall' } };
}

/** The building a tap at (x, y) means, or null. A building stands up from its foot: the tap counts along its height (a tower is
 * taller). A house or tower in reach wins over a wall behind it, so a tower on a wall's end is never taken for the wall. */
export function slotAtPoint(state, x, y, reach = CONFIG.map.tapRadius) {
  let best = null, bestD = reach, wall = null, wallD = reach;
  for (const s of state.slots) {
    if (!s.building) continue;
    if (s.kind === 'wall') { const d = Math.hypot(s.x - x, s.y - y); if (d <= wallD) { wall = s; wallD = d; } continue; }
    const tall = CONFIG.map.tapTall[isTower(s.building) ? 1 : 0];
    const up = Math.max(0, Math.min(tall, s.y - y)); // the nearest point on the line from its foot upwards
    const d = Math.hypot(s.x - x, s.y - up - y);
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best ?? wall;
}

/** Where „sichern“ puts the next tower for a road: on a free end or corner of its wall (there it becomes the corner tower and shoots
 * further), else on a hill beside the road, else on free ground behind the wall. Null when there is no room. */
export function secureTowerSite(state, pathId) {
  const path = state.paths[pathId];
  const { frontDistance, wallLine } = P;
  const at = pointOnPath(path, path.length - frontDistance);
  const far = (n) => Math.hypot(n.x - at.x, n.y - at.y);
  const taken = (n) => state.slots.some(s => s.building && s.kind !== 'wall' && Math.hypot(s.x - n.x, s.y - n.y) < S.same);
  let best = null;
  for (const node of wallNodes(state.slots)) {
    if (far(node) >= wallLine.towerNear || taken(node) || (best && far(node) >= far(best))) continue;
    const { site } = inspectSite(state, 'archer', node.x, node.y);
    if (site) best = site;
  }
  if (best) return best;
  const behind = pointOnPath(path, path.length - frontDistance + wallLine.towerBehind);
  const near = { x: behind.x - behind.uy * wallLine.towerSide, y: behind.y + behind.ux * wallLine.towerSide };
  const terrain = terrainOf(state);
  let ground = null;
  for (let r = 0; r <= wallLine.towerSearch; r += 12) {
    for (let a = 0; a < 24; a++) {
      const { site } = inspectSite(state, 'archer', near.x + Math.cos(a / 12 * Math.PI) * r, near.y + Math.sin(a / 12 * Math.PI) * r);
      if (!site) continue;
      if (siteBonus(terrain, 'archer', site.x, site.y)?.active) return site;
      ground ??= site;
    }
  }
  return ground;
}

/** A free place for a house or a barracks as the card offers it: the first one inside the village (a building's width behind the
 * place of the walls) going out from `toward`; in a full village the free place nearest to the keep. Null when there is no room. */
export function villageSite(state, type, toward) {
  const inside = P.frontDistance - P.spacing;
  let best = null;
  for (let r = 0; r <= 2 * P.frontDistance; r += 12) { // far enough to reach the other side of the keep
    for (let a = 0; a < 24; a++) {
      const { site } = inspectSite(state, type, toward.x + Math.cos(a / 12 * Math.PI) * r, toward.y + Math.sin(a / 12 * Math.PI) * r);
      if (!site) continue;
      if (Math.hypot(site.x, site.y) < inside) return site;
      if (!best || Math.hypot(site.x, site.y) < Math.hypot(best.x, best.y)) best = site;
    }
  }
  return best;
}
