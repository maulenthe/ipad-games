import { THEME } from './theme.js';

const overlaps = (point, x, y, clearance) =>
  (point.x - x) ** 2 + (point.y - y) ** 2 < clearance ** 2;

/** Place decorative trees in clear spaces. The layout is derived from the world, never saved. */
export function treeDecor(regions, slots) {
  const { groups, buildingClearance, castleClearance, featureClearance } = THEME.treeDecor;
  const buildings = slots.filter(slot => slot.building && slot.kind !== 'feature');
  const fields = slots.filter(slot => slot.kind === 'feature');
  const trees = [];
  for (const region of regions) {
    for (const candidates of groups) {
      for (const [dx, dy] of candidates) {
        const x = region.x + dx, y = region.y + dy;
        if (x ** 2 + y ** 2 < castleClearance ** 2 ||
            buildings.some(building => overlaps(building, x, y, buildingClearance)) ||
            fields.some(field => overlaps(field, x, y, featureClearance))) continue;
        trees.push({ x, y });
        break;
      }
    }
  }
  return trees;
}
