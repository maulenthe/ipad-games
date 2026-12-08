import { CONFIG } from '../config.js';
import { terrainBonus } from './terrain.js';

const { distance, bonuses } = CONFIG.synergies;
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
