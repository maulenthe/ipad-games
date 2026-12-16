import { CONFIG } from '../config.js';
import { roadNear } from './map.js';
import { buildRadius, checkGround, farReason, groundAt, hillAim, hillReach, terrainOf } from './terrain.js';

const P = CONFIG.placement;

/** Where a building of this type may stand near (x, y): { site } or { reason } for the player. */
export function inspectSite(state, type, x, y, ignoreId = null) {
  if (state.phase !== 'day') return { reason: 'Baue am Tag.' };
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Object.hasOwn(CONFIG.buildings, type)) {
    return { reason: 'Wähle einen Ort auf der Karte.' };
  }
  const kind = CONFIG.buildings[type].slot;
  const terrain = terrainOf(state);
  // Road defences snap onto the nearest road so they block travel.
  const road = kind === 'wall' ? roadNear(state.paths, x, y, P.wallSnap) : null;
  if (kind === 'wall' && !road) return { reason: 'Tippe näher an eine Straße.' };
  const point = road ?? { x, y };
  const reason = kind === 'wall' ? null : checkGround(state, terrain, type, x, y);
  if (reason) return { reason };
  if (Math.hypot(point.x, point.y) > buildRadius(state)) return { reason: farReason(state) };
  if (Math.hypot(point.x, point.y) < CONFIG.map.castle.radius + P.castleMargin) return { reason: 'Halte Abstand zur Burg.' };
  if (state.slots.some(s => s.id !== ignoreId && s.building && Math.hypot(point.x - s.x, point.y - s.y) < P.spacing)) {
    return { reason: 'Halte Abstand zu anderen Gebäuden.' };
  }
  return { site: { ...point, kind } };
}

/** QA 16.12.: the best tower spot on hill h – the outermost free building spot on its spur (towards the nearest road),
 *  or null when the spur has none (no road, or road and buildings fill it). The hill sign stands here. */
export function spurSpot(state, h) {
  const a = hillAim(h);
  if (a === null) return null;
  const terrain = terrainOf(state);
  const reach = hillReach(h, a);
  for (const k of P.spurSteps) {
    const x = h[0] + Math.cos(a) * reach * k; const y = h[1] + Math.sin(a) * reach * k;
    if (groundAt(terrain, x, y) === 'hill' && inspectSite(state, 'archer', x, y).site) return { x, y };
  }
  return null;
}
