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

/** NK-182/NK-185: how far a grown shape c = [x, y, r] reaches from its centre in direction a (radians), with the waves
 *  of L = { depth, waves, grow }; between (1 − depth) × R and R, R = grow × r (grow 1 = never past the circle).
 *  The phase comes from the position, so each shape differs. */
function lobeReach(c, a, L, aim = null) {
  let w = 0;
  L.waves.forEach(([k, weight, aimed], i) => {
    // An aimed wave peaks towards `aim`; the others take their phase from the position.
    const phase = aimed && aim !== null ? Math.PI / 2 - k * aim : c[0] * (0.011 + i * 0.004) + c[1] * (0.017 - i * 0.005);
    w += weight * Math.sin(k * a + phase);
  });
  return c[2] * (L.grow ?? 1) * (1 - L.depth * (1 - w) / 2);
}

/** NK-185: the direction (radians) from each map hill to the nearest point of its map's roads – the hill sends its spur
 *  that way, so a tower on the spur watches the road. Built once from the config; null for a hill on no map. */
const hillAims = new WeakMap();
let aimsBuilt = false;
export function hillAim(h) {
  if (!aimsBuilt) {
    aimsBuilt = true;
    for (const { terrain } of Object.values(CONFIG.campaigns)) {
      for (const hill of terrain?.hills ?? []) {
        let best = Infinity;
        for (const { pts } of terrain.roads ?? []) {
          for (let i = 1; i < pts.length; i++) {
            const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
            const len = (bx - ax) ** 2 + (by - ay) ** 2;
            const u = len ? Math.max(0, Math.min(1, ((hill[0] - ax) * (bx - ax) + (hill[1] - ay) * (by - ay)) / len)) : 0;
            const px = ax + (bx - ax) * u; const py = ay + (by - ay) * u;
            const d = Math.hypot(px - hill[0], py - hill[1]);
            if (d < best) { best = d; hillAims.set(hill, Math.atan2(py - hill[1], px - hill[0])); }
          }
        }
      }
    }
  }
  return hillAims.get(h) ?? null;
}

/** Distance from (x, y) to the nearest grown edge, measured along its ray (negative = inside). */
function lobeGap(list, x, y, L, aimOf = () => null) {
  let best = Infinity;
  for (const c of list) {
    const d = Math.hypot(x - c[0], y - c[1]);
    if (d - c[2] * (L.grow ?? 1) < best) best = Math.min(best, d - lobeReach(c, Math.atan2(y - c[1], x - c[0]), L, aimOf(c))); // reach ≤ R
  }
  return best;
}

/** True inside a grown edge (fast: the circle and its inner core decide most points without the waves). */
function inLobes(list, x, y, L, aimOf = () => null) {
  const R = L.grow ?? 1; const core = R * (1 - L.depth);
  for (const c of list) {
    const d = Math.hypot(x - c[0], y - c[1]);
    if (d >= c[2] * R) continue;
    if (d < c[2] * core || d < lobeReach(c, Math.atan2(y - c[1], x - c[0]), L, aimOf(c))) return true;
  }
  return false;
}

/** NK-182: forest f = [x, y, r] with bays and tongues. */
export const forestReach = (f, a) => lobeReach(f, a, CONFIG.map.forestLobes);
export const forestGap = (forests, x, y) => lobeGap(forests, x, y, CONFIG.map.forestLobes);
export const inForest = (forests, x, y) => inLobes(forests, x, y, CONFIG.map.forestLobes);
/** NK-185: hill h = [x, y, r] as a long ridge with a shoulder, not a disc. */
export const hillReach = (h, a) => lobeReach(h, a, CONFIG.map.hillLobes, hillAim(h));
export const hillGap = (hills, x, y) => lobeGap(hills, x, y, CONFIG.map.hillLobes, hillAim);

/** NK-187: rock field k = [x, y, r] as a grown outcrop. */
export const rockReach = (k, a) => lobeReach(k, a, CONFIG.map.rockLobes);
export const rockGap = (rocks, x, y) => lobeGap(rocks, x, y, CONFIG.map.rockLobes);
export const inRocks = (rocks, x, y) => inLobes(rocks, x, y, CONFIG.map.rockLobes);
/** NK-188: bog pool p = [x, y, r] with coves and tongues of water (Nebelmoor). */
export const poolReach = (p, a) => lobeReach(p, a, CONFIG.map.poolLobes);
export const poolGap = (pools, x, y) => lobeGap(pools ?? [], x, y, CONFIG.map.poolLobes);
export const inPools = (pools, x, y) => inLobes(pools ?? [], x, y, CONFIG.map.poolLobes);
/** NK-188: gold vein o = [x, y, r] as an outcrop that runs long, not a disc. */
export const oreReach = (o, a) => lobeReach(o, a, CONFIG.map.oreLobes);
export const oreGap = (ore, x, y) => lobeGap(ore ?? [], x, y, CONFIG.map.oreLobes);

/** Ground type at a point: water (river, sea or bog pool), rock, forest, hill or meadow. */
export function groundAt(terrain, x, y) {
  if (distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2) return 'water';
  if (inPools(terrain.pools, x, y)) return 'water';
  if (inRocks(terrain.rocks, x, y)) return 'rock';
  if (inForest(terrain.forests, x, y)) return 'forest';
  if (inLobes(terrain.hills, x, y, CONFIG.map.hillLobes, hillAim)) return 'hill';
  return 'meadow';
}

/** The site rule for one building: what the ground needs and what it gives. */
const RULES = {
  archer: { effect: 'range', ground: 'hill', amount: (t) => t.hillRange, label: 'Hügel', unit: 'Reichweite' },
  mage: { effect: 'range', ground: 'hill', amount: (t) => t.hillRange, label: 'Hügel', unit: 'Reichweite' },
  farm: { effect: 'food', ground: 'open', amount: (t) => t.meadowFood, label: 'Offene Wiese', unit: 'Nahrung' },
};
const NEEDS = { lumber: { circles: 'forests', label: 'am Waldrand', gap: forestGap },
  mason: { circles: 'rocks', label: 'an den Felsen', gap: rockGap }, mine: { circles: 'ore', label: 'an einer Goldader', gap: oreGap } };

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
    && rockGap(terrain.rocks, x, y) >= r && distToPolyline(terrain.river.pts, x, y) >= r + terrain.river.width / 2;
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
  return terrain.hills.filter((h) => Math.hypot(h[0], h[1]) - h[2] < reach
    && !state.slots.some((s) => RULES[s.building?.type]?.ground === 'hill' && hillGap([h], s.x, s.y) < 0));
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
  const pool = poolGap(terrain.pools, x, y);
  if (pool < 0) return 'Hier ist ein Moortümpel.';
  if (ground === 'water') return sea ? 'Hier ist das Meer.' : 'Hier fließt der Bach.';
  if (ground === 'rock') return 'Hier liegen Felsen.';
  if (ground === 'forest') return 'Hier steht Wald. Baue am Waldrand.';
  if (oreGap(terrain.ore, x, y) < 0) return 'Hier liegt eine Goldader. Baue eine Mine daneben.';
  if (Math.hypot(x, y) > buildRadius(state)) return farReason(state);
  if (distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2 + terrain.footprint) return sea ? 'Zu nah am Meer.' : 'Zu nah am Bach.';
  if (pool < terrain.footprint) return 'Zu nah am Tümpel.';
  if (roadNear(state.paths, x, y, terrain.roadClearance)) return 'Halte die Straße frei.';
  const need = NEEDS[type];
  const circles = terrain[need?.circles] ?? [];
  if (need && need.gap(circles, x, y) > terrain.nearRadius) {
    return CONFIG.buildings[type].name + ' braucht einen Platz ' + need.label + '.';
  }
  return null;
}
