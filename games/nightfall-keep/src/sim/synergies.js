import { CONFIG } from '../config.js';
import { terrainBonus } from './terrain.js';
import { inspectSite } from './placement.js';

const { distance, bonuses, dotStep } = CONFIG.synergies;
const limit = distance * distance;
const distanceSquared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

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

/** The partner type this building wants but the village does not have yet, or null. */
export function missingPartner(state, type) {
  const neighbor = bonuses[type]?.neighbor;
  if (!neighbor || state.slots.some(slot => slot.building?.type === neighbor && !slot.building.ruined)) return null;
  return neighbor;
}

export function synergyBonus(state, slot, effect) {
  const ground = terrainBonus(state, slot, effect);
  const rule = bonuses[slot.building?.type];
  if (rule?.effect !== effect) return ground;
  return ground + (nearest(state, slot, rule.neighbor, slot.id) ? rule.amount : 0);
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
    const x0 = Math.ceil((partner.x - distance) / dotStep); const x1 = Math.floor((partner.x + distance) / dotStep);
    const y0 = Math.ceil((partner.y - distance) / dotStep); const y1 = Math.floor((partner.y + distance) / dotStep);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const point = { x: gx * dotStep, y: gy * dotStep };
        const key = gx + ',' + gy;
        if (seen.has(key) || distanceSquared(point, partner) > limit) continue;
        seen.add(key);
        const { site } = inspectSite(state, type, point.x, point.y, ignored);
        // Road defences snap onto the road: only points on the road itself count.
        if (site && Math.hypot(site.x - point.x, site.y - point.y) < dotStep / 2 && distanceSquared(site, partner) <= limit) dots.push(point);
      }
    }
  }
  return dots;
}
