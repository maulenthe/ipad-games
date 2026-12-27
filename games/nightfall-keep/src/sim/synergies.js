import { CONFIG } from '../config.js';
import { siteBonus, terrainBonus, terrainOf } from './terrain.js';
import { inspectSite } from './placement.js';
import { buildingDef } from './rules.js';
import { councilGoldPerHouse } from './council.js';
import { exposedTo } from './exposure.js';
import { distToSegment } from './detour.js';

const { distance, bonuses, dotStep } = CONFIG.synergies;
const limit = distance * distance;
// A wall counts along its whole drawn line, not from its middle: a tower at the far end of a long wall stands beside it too.
const toLine = ({ start, end }, p) => distToSegment(start.x, start.y, end.x, end.y, p.x, p.y) ** 2;
const distanceSquared = (a, b) => (a.wallLine ? toLine(a.wallLine, b) : b.wallLine ? toLine(b.wallLine, a) : (a.x - b.x) ** 2 + (a.y - b.y) ** 2);

function nearest(state, point, type, ignored) {
  let best = null;
  let bestDistance = limit;
  for (const slot of state.slots) {
    if (slot.id === ignored || slot.building?.type !== type || slot.building.ruined) continue;
    const length = distanceSquared(point, slot);
    if (length <= bestDistance) {
      best = slot;
      bestDistance = length;
    }
  }
  return best;
}

export function synergyBonus(state, slot, effect) {
  const ground = terrainBonus(state, slot, effect);
  const rule = bonuses[slot.building?.type];
  if (rule?.effect !== effect) return ground;
  return ground + (nearest(state, slot, rule.neighbor, slot.id) ? rule.amount : 0);
}

/** The bonus of a standing building by its sources, the ground first: [{ source: 'ground', label, unit, effect, amount } |
 * { source: 'pair', partner: building type, effect, amount } | { source: 'council', effect: 'income', amount }]. For the range their
 * sum is synergyBonus; for a house they add up to what it brings above its level (day.js houseIncome). */
export function bonusParts(state, slot) {
  const type = slot.building?.type;
  if (!type || slot.building.ruined) return [];
  const parts = [];
  const ground = siteBonus(terrainOf(state), type, slot.x, slot.y);
  if (ground?.active) parts.push({ source: 'ground', label: ground.label, unit: ground.unit, effect: ground.effect, amount: ground.amount });
  const rule = bonuses[type];
  const partner = rule && nearest(state, slot, rule.neighbor, slot.id);
  if (partner) parts.push({ source: 'pair', partner: partner.building.type, effect: rule.effect, amount: rule.amount });
  // The council's gold per house is part of what the house brings.
  if (type === 'house' && councilGoldPerHouse(state) > 0) parts.push({ source: 'council', effect: 'income', amount: councilGoldPerHouse(state) });
  return parts;
}

/** How far a standing tower shoots: its level plus what its place gives. Combat, the circle on the map and the number in its
 * window all read this. */
export function towerRange(state, slot) {
  const b = slot.building;
  return buildingDef(b.type, b.level, b.path).range + synergyBonus(state, slot, 'range');
}

/** How far a new building of `type` would shoot at `site`: its range plus the ground (hill) and a wall close by – what towerRange
 * says once it stands there. */
export function siteRange(state, type, site) {
  const ground = siteBonus(terrainOf(state), type, site.x, site.y);
  const rule = bonuses[type];
  return CONFIG.buildings[type].range + (ground?.active && ground.effect === 'range' ? ground.amount : 0)
    + (rule?.effect === 'range' && nearest(state, site, rule.neighbor, null) ? rule.amount : 0);
}

/** What a new house at `site` brings every morning: its income plus the ground, a farm close by and the council – what
 * day.js houseIncome says once it stands there. */
export function siteIncome(state, site) {
  const ground = siteBonus(terrainOf(state), 'house', site.x, site.y);
  const rule = bonuses.house;
  return CONFIG.buildings.house.income + councilGoldPerHouse(state) + (ground?.active && ground.effect === 'income' ? ground.amount : 0)
    + (rule?.effect === 'income' && nearest(state, site, rule.neighbor, null) ? rule.amount : 0);
}

export function placementLinks(state, type, point, ignored = null) {
  const links = [];
  const rule = bonuses[type];
  if (rule) {
    const partner = nearest(state, point, rule.neighbor, ignored);
    if (partner) links.push({ partner, beneficiary: type, rule });
  }
  for (const slot of state.slots) {
    const building = slot.building;
    if (slot.id === ignored || !building || building.ruined || distanceSquared(point, slot) > limit) continue;
    const support = bonuses[building.type];
    if (support?.neighbor === type && !nearest(state, slot, type, ignored)) {
      links.push({ partner: slot, beneficiary: building.type, rule: support });
    }
  }
  return links;
}

/** All neighbour bonuses a standing building takes part in: the one it gets and the ones it gives. */
export function slotLinks(state, slot) {
  const type = slot.building?.type;
  if (!type || slot.building.ruined) return [];
  const links = [];
  const rule = bonuses[type];
  const partner = rule && nearest(state, slot, rule.neighbor, slot.id);
  if (partner) links.push({ partner, beneficiary: type, rule });
  for (const other of state.slots) {
    const building = other.building;
    if (other.id === slot.id || !building || building.ruined) continue;
    const support = bonuses[building.type];
    if (support?.neighbor === type && distanceSquared(slot, other) <= limit) links.push({ partner: other, beneficiary: building.type, rule: support });
  }
  return links;
}

/** One pair [building, partner] for each standing building that gets its neighbour bonus (render: stepping-stone paths). */
export function linkedPairs(state) {
  const pairs = [];
  for (const slot of state.slots) {
    const rule = bonuses[slot.building?.type];
    if (!rule || slot.building.ruined) continue;
    const partner = nearest(state, slot, rule.neighbor, slot.id);
    if (partner) pairs.push([slot, partner]);
  }
  return pairs;
}

/** While a building waits for its spot: every standing partner it could pair with. Placed within
 *  `distance` of `partner`, the new building gets (or gives) `rule`. Partners already paired with
 *  another building of this type are left out: a second one would add nothing. */
/** Is `point` on the keep's side of this wall (behind it)? A drawn wall counts along its line, a single palisade across its road. */
export function behindWall(point, wall) {
  const line = wall.wallLine;
  const [ax, ay, dx, dy] = line ? [line.start.x, line.start.y, line.end.x - line.start.x, line.end.y - line.start.y] : [wall.x, wall.y, -wall.uy, wall.ux];
  const side = (x, y) => dx * (y - ay) - dy * (x - ax);
  return side(point.x, point.y) * side(0, 0) > 0;
}

export function pairSpots(state, type, ignored = null) {
  const spots = [];
  const rule = bonuses[type];
  for (const slot of state.slots) {
    const building = slot.building;
    if (slot.id === ignored || !building || building.ruined) continue;
    if (rule?.neighbor === building.type) spots.push({ partner: slot, beneficiary: type, rule });
    const support = bonuses[building.type];
    if (support?.neighbor === type && !nearest(state, slot, type, ignored)) {
      spots.push({ partner: slot, beneficiary: building.type, rule: support });
    }
  }
  return spots;
}

/** Buildable points (on a coarse world grid) where the new building would pair with one of `spots`:
 *  the green dots of the build preview, so the player looks for the place instead of guessing it. */
export function pairDots(state, type, spots, ignored = null) {
  const dots = [];
  const seen = new Set();
  for (const { partner } of spots) {
    const { start = partner, end = partner } = partner.wallLine ?? {};
    const x0 = Math.ceil((Math.min(start.x, end.x) - distance) / dotStep); const x1 = Math.floor((Math.max(start.x, end.x) + distance) / dotStep);
    const y0 = Math.ceil((Math.min(start.y, end.y) - distance) / dotStep); const y1 = Math.floor((Math.max(start.y, end.y) + distance) / dotStep);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const point = { x: gx * dotStep, y: gy * dotStep };
        const key = gx + ',' + gy;
        if (seen.has(key) || distanceSquared(point, partner) > limit) continue;
        seen.add(key);
        const { site } = inspectSite(state, type, point.x, point.y, ignored);
        // Road defences snap onto the road: only points on the road itself count.
        if (!site || Math.hypot(site.x - point.x, site.y - point.y) >= dotStep / 2 || distanceSquared(site, partner) > limit) continue;
        // A tower beside a wall belongs behind it: no dot recommends a place in front, where the enemy reaches it first.
        if ((CONFIG.buildings[type].range && partner.kind === 'wall' && !behindWall(point, partner)) || (CONFIG.buildings[type].slot !== 'wall' && exposedTo(state, point))) continue;
        dots.push(point);
      }
    }
  }
  return dots;
}
