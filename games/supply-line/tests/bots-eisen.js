const CONFIG_TOWER = new Set(['crossbow', 'mortar']);

// Bot build lists for map 5 "Eisenkessel" (SL-032; own face 08.12.: a pinwheel round the HQ). Not a test file itself.
// Coordinates: HQ at (19,12). The north front comes down at column 27 and runs over the HQ on row 11 (columns 17–37),
// the south front comes up at column 12 and runs under it on row 14 (columns 2–22). Between them lies the cauldron:
// the free tiles beside the HQ (columns 17, 18, 21, 22, rows 12–13) reach both fronts.
// Ore (19,5) lies in the north blade, coal (19,19) in the south blade; forest beside both.

// Two crossbows beside the HQ, no supply chain at all.
export const PASSIVE_E = [['crossbow', 18, 12], ['crossbow', 21, 13]];

// Chain A between the fronts, crossbows in the cauldron.
const OPENING = [
  ['sawmill', 21, 9], ['boltshop', 20, 10], ['crossbow', 18, 12], ['crossbow', 21, 13],
  ['sawmill', 18, 16], ['boltshop', 19, 15], ['crossbow', 21, 12], ['crossbow', 18, 13],
  ['depot', 20, 9], ['sawmill', 22, 9], ['boltshop', 21, 10],
];

const RESEARCH = [['lab', 22, 10], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// The north front only: crossbows in the north blade (they never see the south front).
export const NORTH_E = [...OPENING, ...RESEARCH,
  ['crossbow', 18, 8], ['crossbow', 18, 9], ['crossbow', 23, 9], ['crossbow', 19, 8],
  ['sawmill', 21, 8], ['boltshop', 19, 10], ['crossbow', 18, 7], ['crossbow', 20, 7]];

// Both fronts: a depot into each blade, chain B (ore in the north, coal in the south), crossbows and mortars in the
// cauldron, where they reach both fronts.
export const BOTH_E = [...OPENING,
  ['depot', 19, 16], ['mine', 20, 6], ['colliery', 19, 19], ['smelter', 19, 10], ['foundry', 20, 15],
  ['crossbow', 22, 12], ['crossbow', 17, 13], ['mortar', 17, 12], ['mortar', 22, 13],
  ...RESEARCH,
  ['sawmill', 17, 16], ['boltshop', 20, 16], ['upgradeDepot', 20, 9], ['mine', 19, 6], ['upgradeDepot', 19, 16], ['colliery', 20, 19],
  ['smelter', 18, 15], ['mortar', 16, 12], ['mortar', 23, 13], ['crossbow', 23, 12], ['crossbow', 16, 13]];

const without = (list, rm) => list.filter((o) => !rm.some((r) => r[0] === o[0] && r[1] === o[1] && r[2] === o[2]));
const LAST = [['crossbow', 23, 12], ['crossbow', 16, 13], ['mortar', 16, 12], ['mortar', 23, 13]];

// Challenge "at most 8 towers": 6 crossbows and 2 mortars in the cauldron, the spare gold goes into upgrades.
export const LEAN_E = without(BOTH_E, LAST);
// 8 towers in the wrong place: the same towers in the blades, where each reaches only one front.
const OUT = { '18,12': [18, 9], '21,13': [21, 15], '21,12': [19, 9], '18,13': [17, 15], '22,12': [23, 9], '17,13': [21, 17],
  '17,12': [18, 8], '22,13': [20, 18] };
export const LEAN_OUT_E = LEAN_E.map((o) => (OUT[`${o[1]},${o[2]}`] && CONFIG_TOWER.has(o[0]) ? [o[0], ...OUT[`${o[1]},${o[2]}`]] : o));
