// A wall line crosses roads; each intersection becomes a destructible defence.
import { CONFIG } from '../config.js';
import { inspectSite } from './placement.js';
import { buildCostOf } from './rules.js';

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
  const sites = [], edges = new Set();
  const virtual = { ...state, slots: [...state.slots] };
  for (const path of state.paths) {
    const point = intersection(start, end, path.pts[1], path.pts[2]);
    if (!point) continue;
    const { site } = inspectSite(virtual, 'palisade', point.x, point.y);
    if (!site || edges.has(site.edge)) continue;
    sites.push(site); edges.add(site.edge);
    virtual.slots.push({ ...site, id: -sites.length, building: { type: 'palisade' } });
  }
  if (!sites.length) return { reason: 'Die Mauer muss eine freie Straße in deinem Reich kreuzen.' };
  const cost = sites.length * buildCostOf(state, 'palisade');
  if (state.slots.filter(slot => slot.building).length + sites.length > CONFIG.placement.maxBuildings) return { reason: 'Dein Reich hat die Baugrenze erreicht.' };
  if (state.gold < cost) return { reason: 'Nicht genug Gold für diesen Mauerzug.' };
  return { start, end, sites, cost };
}
