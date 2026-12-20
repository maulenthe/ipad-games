// A shortage is visible only after the simulation reports a real input or ammo stop.
import { def } from './network.js';

export function missingMaterials(building) {
  const type = def(building.type);
  if (!type) return [];
  if (type.tower && building.status === 'noAmmo') return [type.tower.ammo];
  if (type.recipe && building.status === 'noInput' && !building.working) {
    return Object.entries(type.recipe.in).filter(([good, amount]) => (building.input[good] ?? 0) < amount)
      .map(([good]) => good);
  }
  return [];
}
