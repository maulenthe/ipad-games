// A wall line crosses roads; each intersection becomes a destructible defence.
import { CONFIG } from '../config.js';
import { inspectSite } from './placement.js';
import { buildCostOf } from './rules.js';
import { buildPaths, pointOnPath } from './map.js';
import { terrainOf } from './terrain.js';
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

/** Read-only preview, including all validated road intersections and their total cost. */
export function planWallLine(state, start, end) {
  const limits = CONFIG.placement.wallLine;
  if (!start || !end || ![start.x, start.y, end.x, end.y].every(Number.isFinite)) return { reason: 'Ziehe eine Mauer über eine Straße.' };
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length < limits.minLength || length > limits.maxLength) return { reason: 'Ziehe eine kürzere oder längere Mauer.' };
  const dx = end.x - start.x, dy = end.y - start.y;
  const t = Math.max(0, Math.min(1, -(start.x * dx + start.y * dy) / (length * length)));
  if (Math.hypot(start.x + t * dx, start.y + t * dy) < CONFIG.map.castle.radius + CONFIG.placement.castleMargin) {
    return { reason: 'Halte Abstand zur Burg.' };
  }
  const sites = [];
  const virtual = { ...state, slots: [...state.slots] };
  for (const { pts } of state.paths) {
    let point = null;
    for (let i = 1; i < pts.length && !point; i++) point = intersection(start, end, pts[i - 1], pts[i]);
    if (!point) continue;
    const { site } = inspectSite(virtual, 'palisade', point.x, point.y);
    if (!site) continue;
    sites.push(site);
    virtual.slots.push({ ...site, id: -sites.length, building: { type: 'palisade' } });
  }
  if (!sites.length) return { reason: NO_ROAD };
  // A drawn wall costs by its length, at least one palisade.
  const each = buildCostOf(state, 'palisade');
  const cost = Math.max(each, Math.ceil(each * length / limits.lengthPerPalisade));
  if (state.slots.filter(slot => slot.building).length + sites.length > CONFIG.placement.maxBuildings) return { reason: 'Dein Dorf hat die Baugrenze erreicht.' };
  if (state.gold < cost) return { reason: 'Nicht genug Gold für diesen Mauerzug.' };
  return { start, end, sites, cost, detours: wallEffect(state, sites, { start, end }) };
}

/** A ready wall line across one road where it meets the village (the lesson's ghost wall).
 * Tries the front first, then a little further out and in; returns the first valid plan, else the most telling reason (gold before road). */
export function suggestWallLine(state, pathId) {
  const { suggestHalf, suggestSteps } = CONFIG.placement.wallLine;
  const road = state.paths[pathId];
  let best = null;
  for (const shift of suggestSteps) {
    const p = pointOnPath(road, road.length - CONFIG.placement.frontDistance - shift);
    const plan = planWallLine(state, { x: p.x - p.uy * suggestHalf, y: p.y + p.ux * suggestHalf },
      { x: p.x + p.uy * suggestHalf, y: p.y - p.ux * suggestHalf });
    if (!plan.reason) return plan;
    if (!best || best.reason === NO_ROAD) best = plan;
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
  if (!touched.length) return [];
  const slots = [...state.slots, { ...site, id: state.slots.length, building: { type } }];
  const paths = buildPaths(terrainOf(state), slots, touched.map(t => t.slot));
  return touched.map(({ pathId, slot, before }) =>
    ({ pathId, before, detour: paths[pathId].walls.find(w => w.slot === slot).detour }));
}

/** A wall line grows as one: upgrades and refits act on every part at the same stage (the slot alone outside a line). */
export function lineMates(state, slot) {
  const { type, level, path } = slot.building;
  return (slot.wallLine?.parts ?? [slot.id]).map(id => state.slots[id])
    .filter(s => s?.building?.type === type && s.building.level === level && s.building.path === path);
}

/** Why a wall line cannot grow now, or null: every part must stand. */
export function lineReason(state, slot) {
  return (slot.wallLine?.parts ?? []).some(id => state.slots[id]?.building?.ruined)
    ? 'Baue zuerst die Ruinen in diesem Mauerzug wieder auf.' : null;
}
