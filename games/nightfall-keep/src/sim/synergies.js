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
  if (state.campaign === 'classic') return 0;
  const ground = terrainBonus(state, slot, effect);
  const rule = bonuses[slot.building?.type];
  if (rule?.effect !== effect) return ground;
  return ground + (nearest(state, slot, rule.neighbor, slot.id) ? rule.amount : 0);
}

export function placementLinks(state, type, point, ignored = null) {
  if (state.campaign === 'classic') return [];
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
