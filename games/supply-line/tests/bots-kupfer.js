// Bot build lists for map 3 "Kupferschlucht" (SL-032). Not a test file itself.
// Coordinates: HQ at (21,9) inside the loop of the path (column 16, row 5, column 27).
// Copper lies west (12–13, 9–10), coal east (29–30, 11–13) of the HQ.

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_K = [['crossbow', 18, 8], ['crossbow', 25, 8]];

// Chain A next to the HQ and crossbows on both sides of the loop.
const OPENING = [
  ['sawmill', 23, 11], ['boltshop', 20, 9], ['crossbow', 18, 8], ['crossbow', 25, 8], ['crossbow', 21, 6],
  ['sawmill', 24, 11], ['boltshop', 20, 10], ['crossbow', 18, 11], ['crossbow', 25, 11],
];

const RESEARCH = [['lab', 21, 12], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// Crossbows only: more bolts, more crossbows, a lab – but no chain D.
export const CROSSBOWS_K = [...OPENING, ['sawmill', 23, 12], ['boltshop', 19, 10], ['crossbow', 22, 6], ...RESEARCH,
  ['crossbow', 22, 13], ['crossbow', 18, 9], ['crossbow', 25, 9], ['sawmill', 24, 12], ['boltshop', 19, 11]];

// Chain D: two depots west to the copper, two depots east to the coal, winders at the HQ, Tesla coils
// at the corners of the loop. 5 crossbows – breaks the challenge (4), see LEAN_K in kupferschlucht.test.js.
export const TESLA_K = [...OPENING,
  ['depot', 18, 10], ['depot', 15, 10], ['coppermine', 13, 10], ['coppermine', 13, 9],
  ['depot', 25, 10], ['depot', 28, 10], ['colliery', 29, 11], ['colliery', 29, 12], ['winder', 22, 12],
  ['tesla', 18, 7], ['tesla', 25, 7], ['winder', 21, 13], ['tesla', 21, 7],
  ...RESEARCH,
  ['coppermine', 12, 10], ['colliery', 30, 11], ['winder', 18, 12], ['tesla', 18, 13], ['tesla', 25, 13],
  ['sawmill', 23, 12], ['boltshop', 19, 10]];
