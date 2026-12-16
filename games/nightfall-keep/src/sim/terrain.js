// NK 3.0 terrain: grown ground (river, hills, forest, rocks) that blocks building and gives site bonuses.
// Pure functions over config data; the terrain is never saved.
import { CONFIG } from '../config.js';
import { roadNear } from './map.js';
import { castleProjectLevel } from './campaign.js';

export function terrainOf(state) {
  return CONFIG.campaigns[state.campaign].terrain;
}

/** Build radius of the village: the map's base plus the growth of the keep stage (NK-091). */
export function buildRadius(state) {
  return terrainOf(state).buildRadius + CONFIG.castle.buildGrowth[castleProjectLevel(state)];
}

/** Reason for a site outside the village ground; names the way to grow it while the keep can still grow. */
export function farReason(state) {
  const grows = castleProjectLevel(state) < CONFIG.castle.buildGrowth.length - 1;
  return grows ? 'Baue näher am Dorf. Burgbau am Steinmetz vergrößert das Baugebiet.' : 'Baue näher am Dorf.';
}

/** Distance from (x, y) to a polyline given as [[x, y], ...]. */
export function distToPolyline(pts, x, y) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

/** Where roads ([[x, y], ...] each) cross the river: [x, y, ux, uy] with the road direction (one per road segment). */
export function roadCrossings(riverPts, roads) {
  const out = [];
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 0; d < len; d += 4) {
        const x = ax + (bx - ax) * d / len; const y = ay + (by - ay) * d / len;
        if (distToPolyline(riverPts, x, y) < 3) { out.push([x, y, (bx - ax) / len, (by - ay) / len]); break; }
      }
    }
  }
  return out;
}

/** NK-150: a road of the second act that crosses the frozen brook (winter map) has no bridge – the ice carries it from its night. */
export function iceRoad(terrain, path) {
  return terrain.look === 'winter' && path.opens > 1 && !terrain.river.sea
    && roadCrossings(terrain.river.pts, [path.pts.map((q) => [q.x, q.y])]).length > 0;
}

/** Distance from (x, y) to the edge of the nearest circle (negative = inside). */
function edgeDistance(circles, x, y) {
  let best = Infinity;
  for (const [cx, cy, r] of circles) best = Math.min(best, Math.hypot(x - cx, y - cy) - r);
  return best;
}

/** NK-182: how far forest f = [x, y, r] reaches from its centre in direction a (radians); between (1 − depth) × r and r. */
export function forestReach(f, a) {
  const L = CONFIG.map.forestLobes;
  let w = 0;
  L.waves.forEach(([k, weight], i) => { w += weight * Math.sin(k * a + f[0] * (0.011 + i * 0.004) + f[1] * (0.017 - i * 0.005)); });
  return f[2] * (1 - L.depth * (1 - w) / 2);
}

/** NK-182: distance from (x, y) to the edge of the nearest forest, measured along its ray (negative = inside). */
export function forestGap(forests, x, y) {
  let best = Infinity;
  for (const f of forests) {
    const d = Math.hypot(x - f[0], y - f[1]);
    if (d - f[2] < best) best = Math.min(best, d - forestReach(f, Math.atan2(y - f[1], x - f[0]))); // reach ≤ r
  }
  return best;
}

/** NK-182: true inside a forest's edge (fast: the circle and its inner core decide most points without the waves). */
export function inForest(forests, x, y) {
  const core = 1 - CONFIG.map.forestLobes.depth;
  for (const f of forests) {
    const d = Math.hypot(x - f[0], y - f[1]);
    if (d >= f[2]) continue;
    if (d < f[2] * core || d < forestReach(f, Math.atan2(y - f[1], x - f[0]))) return true;
  }
  return false;
}

/** Ground type at a point: water (river, sea or bog pool), rock, forest, hill or meadow. */
export function groundAt(terrain, x, y) {
  if (distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2) return 'water';
  if (terrain.pools && edgeDistance(terrain.pools, x, y) < 0) return 'water';
  if (edgeDistance(terrain.rocks, x, y) < 0) return 'rock';
  if (inForest(terrain.forests, x, y)) return 'forest';
  if (edgeDistance(terrain.hills, x, y) < 0) return 'hill';
  return 'meadow';
}

/** The site rule for one building: what the ground needs and what it gives. */
const RULES = {
  archer: { effect: 'range', ground: 'hill', amount: (t) => t.hillRange, label: 'Hügel', unit: 'Reichweite' },
  mage: { effect: 'range', ground: 'hill', amount: (t) => t.hillRange, label: 'Hügel', unit: 'Reichweite' },
  farm: { effect: 'food', ground: 'open', amount: (t) => t.meadowFood, label: 'Offene Wiese', unit: 'Nahrung' },
};
const NEEDS = { lumber: { circles: 'forests', label: 'am Waldrand' }, mason: { circles: 'rocks', label: 'an den Felsen' },
  mine: { circles: 'ore', label: 'an einer Goldader' } };

export function siteRule(type) { return RULES[type] ?? null; }
export function siteNeed(type) { return NEEDS[type] ?? null; }
/** False when the map has no ground in reach for this building (e.g. no gold vein, no forest). */
export function siteExists(terrain, type) {
  const reach = terrain.buildRadius + terrain.nearRadius;
  return !NEEDS[type] || (terrain[NEEDS[type].circles] ?? []).some(([x, y, r]) => Math.hypot(x, y) - r < reach);
}

function isOpen(terrain, x, y) {
  const r = terrain.openRadius;
  return groundAt(terrain, x, y) === 'meadow' && forestGap(terrain.forests, x, y) >= r
    && edgeDistance(terrain.rocks, x, y) >= r && distToPolyline(terrain.river.pts, x, y) >= r + terrain.river.width / 2;
}

/** Bonus a building of this type gets at (x, y): { effect, amount, active }. */
export function siteBonus(terrain, type, x, y) {
  const rule = RULES[type];
  if (!rule) return null;
  const ground = groundAt(terrain, x, y);
  const active = rule.ground === 'open' ? isOpen(terrain, x, y) : ground === rule.ground;
  return { effect: rule.effect, amount: rule.amount(terrain), active, label: rule.label, unit: rule.unit };
}

/**
 * NK-141 (QA 14.12.): hills in reach of the village with no tower on them yet – each still offers the range bonus.
 * (The archer tower is open from night 1 on every map.)
 */
export function freeHills(state) {
  const terrain = terrainOf(state);
  const reach = buildRadius(state);
  return terrain.hills.filter(([x, y, r]) => Math.hypot(x, y) - r < reach
    && !state.slots.some((s) => RULES[s.building?.type]?.ground === 'hill' && Math.hypot(s.x - x, s.y - y) < r));
}

/** Terrain bonus of a built slot for an effect (0 off terrain maps). */
export function terrainBonus(state, slot, effect) {
  const terrain = terrainOf(state);
  const type = slot.building?.type;
  if (RULES[type]?.effect !== effect) return 0;
  const bonus = siteBonus(terrain, type, slot.x, slot.y);
  return bonus.active ? bonus.amount : 0;
}

/** Free ground check for a non-road building. Returns the player-facing reason, or null on free ground. */
export function checkGround(state, terrain, type, x, y) {
  const ground = groundAt(terrain, x, y);
  const sea = terrain.river.sea;
  const pool = edgeDistance(terrain.pools ?? [], x, y);
  if (pool < 0) return 'Hier ist ein Moortümpel.';
  if (ground === 'water') return sea ? 'Hier ist das Meer.' : 'Hier fließt der Bach.';
  if (ground === 'rock') return 'Hier liegen Felsen.';
  if (ground === 'forest') return 'Hier steht Wald. Baue am Waldrand.';
  if (edgeDistance(terrain.ore ?? [], x, y) < 0) return 'Hier liegt eine Goldader. Baue eine Mine daneben.';
  if (Math.hypot(x, y) > buildRadius(state)) return farReason(state);
  if (distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2 + terrain.footprint) return sea ? 'Zu nah am Meer.' : 'Zu nah am Bach.';
  if (pool < terrain.footprint) return 'Zu nah am Tümpel.';
  if (roadNear(state.paths, x, y, terrain.roadClearance)) return 'Halte die Straße frei.';
  const need = NEEDS[type];
  const circles = terrain[need?.circles] ?? [];
  if (need && (need.circles === 'forests' ? forestGap(circles, x, y) : edgeDistance(circles, x, y)) > terrain.nearRadius) {
    return CONFIG.buildings[type].name + ' braucht einen Platz ' + need.label + '.';
  }
  return null;
}
