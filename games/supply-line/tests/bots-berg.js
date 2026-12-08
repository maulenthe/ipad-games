// Bot build lists for map 6 "Bergpass" (own shape since 08.12., SL 1.1 Punkt 7). Not a test file itself.
// Coordinates: HQ at (12,13) in the valley right at the slope, forests (8–9, 11–13) and (12–13, 9–10), one on the plateau (19–20, 12–13). The slope
// (Hang) covers columns 15–18, rows 0–15. The tight bends (Kehren) on the plateau: five lanes on rows 3, 5, 7, 9, 11
// between columns 21 and 34, one free row between two lanes. Then down column 21, west on row 17 and south on
// column 17 (at the foot of the slope) to the exit.

// Two crossbows at the last corner (17,17), no supply chain at all.
export const PASSIVE_P = [['crossbow', 15, 16], ['crossbow', 14, 17]];

// Chain A next to the HQ, crossbows and a depot at the last corner.
const OPENING = [
  ['sawmill', 12, 10], ['boltshop', 11, 12], ['crossbow', 15, 16], ['crossbow', 14, 17],
  ['sawmill', 13, 10], ['boltshop', 14, 12], ['crossbow', 15, 15],
  ['depot', 14, 16], ['crossbow', 16, 18], ['crossbow', 16, 17],
];
const RESEARCH = [['lab', 10, 15], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'depot2'], ['research', 'reserve']];

// The foot only: crossbows along the last lanes (column 21, row 17, column 17). Never climbs over the slope.
export const VALLEY_P = [...OPENING, ...RESEARCH,
  ['sawmill', 9, 12], ['boltshop', 10, 12], ['depot', 17, 16], ['crossbow', 19, 18], ['crossbow', 19, 16], ['crossbow', 18, 18],
  ['crossbow', 14, 19], ['sawmill', 9, 13], ['boltshop', 11, 15], ['depot', 19, 14], ['crossbow', 20, 14], ['crossbow', 22, 14],
  ['crossbow', 19, 15], ['crossbow', 20, 15], ['crossbow', 15, 18], ['upgradeDepot', 19, 14], ['upgradeDepot', 17, 16],
  ['crossbow', 22, 12], ['crossbow', 22, 16], ['crossbow', 18, 19], ['crossbow', 23, 14], ['crossbow', 16, 19]];

// Into the bends over the slope: two depots on the Hang, one on the plateau – four with the depot at the corner.
// The links across the slope carry 40 % less: a sawmill and a workshop on the plateau make bolts next to the bends.
// A crossbow in a free row between two lanes covers both.
export const KEHREN_P = [...OPENING.slice(0, 7),
  ['depot', 15, 12], ['depot', 17, 10], ['depot', 19, 8],
  ['crossbow', 22, 8], ['crossbow', 21, 6], ['crossbow', 21, 10], ['crossbow', 20, 6], ...RESEARCH,
  ['sawmill', 19, 12], ['boltshop', 19, 10], ['upgrade', 22, 8, 0], ['upgrade', 22, 8, 0], ['upgrade', 21, 10, 0], ['upgrade', 21, 10, 0],
  ['crossbow', 20, 10], ['sawmill', 9, 12], ['boltshop', 18, 9], ['crossbow', 20, 8],
  ['upgrade', 21, 6, 0], ['upgrade', 21, 6, 0], ['depot', 14, 16], ['crossbow', 16, 17], ['crossbow', 16, 18], ['crossbow', 19, 6], ['crossbow', 19, 11],
  ['upgrade', 20, 10, 0], ['upgrade', 20, 10, 0], ['upgrade', 20, 8, 0], ['upgrade', 20, 8, 0], ['crossbow', 19, 5], ['upgradeDepot', 19, 8], ['crossbow', 22, 6], ['crossbow', 22, 10], ['crossbow', 23, 8], ['crossbow', 19, 4]];

// Round the foot of the slope, then up the flat plateau edge (column 19) to the lowest bends: four depots, no slope
// crossing. A sawmill and a workshop at the plateau forest make bolts next to the bends.
export const FOOT_P = [...OPENING, ...RESEARCH,
  ['depot', 17, 16], ['crossbow', 19, 18], ['crossbow', 19, 16], ['depot', 19, 14], ['crossbow', 20, 14],
  ['sawmill', 19, 12], ['boltshop', 18, 13], ['depot', 19, 11], ['crossbow', 21, 10], ['crossbow', 20, 10],
  ['sawmill', 9, 12], ['boltshop', 10, 12], ['upgrade', 21, 10, 0], ['upgrade', 21, 10, 0], ['crossbow', 20, 9], ['crossbow', 22, 14],
  ['upgrade', 20, 14, 0], ['upgrade', 20, 14, 0], ['crossbow', 18, 18], ['crossbow', 20, 15], ['sawmill', 20, 13],
  ['crossbow', 14, 19], ['crossbow', 19, 15]];
