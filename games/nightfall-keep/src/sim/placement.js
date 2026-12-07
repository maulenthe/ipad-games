import { CONFIG } from '../config.js';
import { buildRequirement } from './rules.js';
import { checkGround, terrainOf } from './terrain.js';

const P = CONFIG.placement;
const ROOT3 = Math.sqrt(3);

function regionWithRoom(regions, x, y) {
  const radius = CONFIG.map.regionSize - P.edgeMargin;
  return regions.find(region => {
    const dx = Math.abs(region.x - x);
    const dy = Math.abs(region.y - y);
    return dx <= ROOT3 * radius / 2 && dx + ROOT3 * dy <= ROOT3 * radius;
  });
}

/** Snap a palisade to a road so it blocks travel. Every edge stays stable after conquest. */
function roadNear(regions, x, y) {
  let nearest = null;
  let distance = P.wallSnap;
  for (const child of regions) {
    if (child.parent < 0) continue;
    const parent = regions[child.parent];
    const dx = parent.x - child.x, dy = parent.y - child.y;
    const length = Math.hypot(dx, dy);
    const ux = dx / length, uy = dy / length;
    const along = (x - child.x) * ux + (y - child.y) * uy;
    if (along <= P.roadJunctionMargin || along >= length - P.roadJunctionMargin) continue;
    const px = child.x + along * ux, py = child.y + along * uy;
    const d = Math.hypot(x - px, y - py);
    if (d >= distance) continue;
    distance = d;
    nearest = { x: px, y: py, ux, uy, edge: child.id };
  }
  return nearest;
}

export function inspectSite(state, type, x, y, ignoreId = null) {
  if (state.phase !== 'day') return { reason: 'Baue am Tag.' };
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Object.hasOwn(CONFIG.buildings, type)) {
    return { reason: 'Wähle einen Ort auf der Karte.' };
  }
  const kind = CONFIG.buildings[type].slot;
  const requirement = buildRequirement(state, type);
  if (requirement) return { reason: requirement };
  const terrain = terrainOf(state);
  if (kind === 'feature' && !terrain) return { reason: 'Dieses Gebäude braucht sein Rohstofffeld.' };
  const road = kind === 'wall' ? roadNear(state.regions, x, y) : null;
  if (kind === 'wall' && !road) return { reason: 'Tippe näher an eine Straße.' };
  const point = road ?? { x, y };
  // Terrain maps: the village is one open area around the keep, the ground decides.
  const ground = terrain && kind !== 'wall' ? checkGround(state, terrain, type, x, y) : {};
  if (ground.reason) return { reason: ground.reason };
  const region = terrain ? (Math.hypot(point.x, point.y) <= terrain.buildRadius ? state.regions[0] : null)
    : regionWithRoom(state.regions, point.x, point.y);
  if (!region?.owned) return { reason: terrain ? 'Baue näher am Dorf.' : 'Wähle einen Ort in deinem Reich mit Abstand zum Rand.' };
  if (Math.hypot(point.x, point.y) < CONFIG.map.castle.radius + P.castleMargin) return { reason: 'Halte Abstand zur Burg.' };
  if (state.slots.some(s => s.id !== ignoreId && (s.building || (s.kind === 'feature' && !s.free))
      && Math.hypot(point.x - s.x, point.y - s.y) < P.spacing)) {
    return { reason: 'Halte Abstand zu anderen Gebäuden.' };
  }
  const site = { ...point, kind, regionId: region.id, free: true };
  if (ground.feature) Object.assign(site, { kind: 'feature', feature: ground.feature });
  return { site };
}
