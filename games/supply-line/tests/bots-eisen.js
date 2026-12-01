// Bot build lists for map 5 "Eisenkessel" (SL-032). Not a test file itself.
// Coordinates: HQ at (19,12) between the fronts. North front rows 11, 7, 3 (gate top left),
// south front rows 14, 18, 22 (gate bottom left). Both enter on the right edge.
// A tower beside the HQ (rows 12–13) reaches the inner lanes of both fronts.

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_E = [['crossbow', 18, 13], ['crossbow', 21, 12]];

// Chain A at the HQ and crossbows beside the HQ (they reach both fronts).
const OPENING = [
  ['sawmill', 17, 12], ['boltshop', 18, 12], ['crossbow', 18, 13], ['crossbow', 21, 12],
  ['sawmill', 16, 13], ['boltshop', 21, 13], ['crossbow', 22, 12], ['crossbow', 23, 12],
  ['sawmill', 16, 12], ['boltshop', 22, 13],
];

const RESEARCH = [['lab', 23, 13], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// The north front only: crossbows between the north lanes, nothing for the outer south lanes.
export const NORTH_E = [...OPENING, ['depot', 20, 9], ...RESEARCH,
  ['crossbow', 18, 9], ['crossbow', 19, 9], ['crossbow', 21, 9], ['crossbow', 18, 10],
  ['sawmill', 17, 13], ['boltshop', 19, 10], ['crossbow', 21, 10], ['crossbow', 17, 9]];

// Both fronts: a depot into each front, chain B (ore behind the north front, coal behind the south front),
// crossbows and mortars between the lanes of both fronts.
export const BOTH_E = [...OPENING,
  ['depot', 20, 9], ['depot', 20, 16], ['crossbow', 18, 9], ['crossbow', 18, 16],
  ['mine', 20, 6], ['colliery', 20, 19], ['smelter', 19, 10], ['foundry', 19, 15],
  ['crossbow', 21, 9], ['crossbow', 19, 17], ['mortar', 17, 10], ['mortar', 18, 15],
  ...RESEARCH,
  ['sawmill', 17, 13], ['boltshop', 21, 10], ['upgradeDepot', 20, 9], ['mine', 21, 6], ['upgradeDepot', 20, 16], ['colliery', 21, 19],
  ['smelter', 20, 15], ['mortar', 19, 9], ['mortar', 17, 16], ['crossbow', 17, 9], ['crossbow', 18, 17]];

const without = (list, rm) => list.filter((o) => !rm.some((r) => r[0] === o[0] && r[1] === o[1] && r[2] === o[2]));
const OUTER_BOWS = [['crossbow', 17, 9], ['crossbow', 18, 17], ['crossbow', 22, 12], ['crossbow', 23, 12]];

// Challenge "at most 8 towers": both fronts, 4 crossbows and 4 mortars, the spare gold goes into upgrades.
export const LEAN_E = without(BOTH_E, [...OUTER_BOWS, ['mortar', 19, 9], ['mortar', 17, 16]]);
// 8 towers without the right mix: only 2 crossbows at the fronts, the rest at the HQ.
export const LEAN_BOWS_E = without(BOTH_E, [...OUTER_BOWS, ['crossbow', 21, 9], ['crossbow', 19, 17]]);
