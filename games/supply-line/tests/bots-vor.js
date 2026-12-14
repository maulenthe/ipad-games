// Bot build lists for map 9 "Vorposten" (SL-056). Not a test file itself.
// Coordinates: HQ at (5,10) in the west, Vorposten (second HQ) at (23,10) between the middle lanes. The path enters
// east on row 6, runs down col 29, loops (row 18, col 36, row 22), up col 20, west on row 4, down col 11 past the HQ
// and leaves west on row 18. Forest at the HQ (2–4,6–8) and the Vorposten (25–27,7–9), ore (7–8,14–15) west,
// coal (25–26,13–14) at the Vorposten.

// One crossbow at each HQ, no supply chain at all.
export const PASSIVE_V = [['crossbow', 21, 10], ['crossbow', 9, 10]];

// Chain A at the Vorposten (the enemies pass it first: col 29, then col 20) and at the HQ (col 11).
const EAST = [
  ['sawmill', 25, 9], ['boltshop', 23, 12], ['crossbow', 21, 10], ['crossbow', 26, 11],
  ['sawmill', 26, 9], ['crossbow', 21, 12],
];
const WEST = [
  ['sawmill', 4, 8], ['boltshop', 5, 9], ['crossbow', 9, 10], ['crossbow', 9, 12],
  ['sawmill', 3, 8], ['crossbow', 8, 8],
];
const MORE = [['crossbow', 26, 12], ['crossbow', 8, 13], ['sawmill', 4, 7], ['boltshop', 6, 8], ['boltshop', 24, 12], ['crossbow', 22, 8]];
const LAB = [['lab', 7, 12], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'depot2'], ['research', 'reserve']];

// Two networks on their own: crossbows only, never linked.
export const SPLIT_V = [...EAST, ...WEST, ...LAB, ...MORE, ['crossbow', 8, 11], ['crossbow', 21, 9]];

// One network: 5 depots along row 11 from the HQ to the Vorposten, then grenades from ore (west) and coal
// (Vorposten) with mortars at both.
const LINK = [['depot', 9, 11], ['depot', 12, 11], ['depot', 15, 11], ['depot', 18, 11], ['depot', 21, 11]];
const CHAIN_B = [
  ['mine', 7, 14], ['colliery', 25, 13], ['smelter', 7, 11], ['foundry', 22, 12],
  ['mortar', 21, 13], ['mortar', 10, 12], ['mortar', 25, 11], ['mortar', 9, 9], ['crossbow', 10, 9], ['crossbow', 21, 9],
];
export const LINK_V = [...EAST, ...WEST, ...LAB, ...MORE, ...LINK, ...CHAIN_B];

// The challenge (at most 4 depots): „Depot II“ first, then 4 depots with radius 4 reach the Vorposten.
const LAB_II = [['lab', 7, 12], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];
const LINK_II = [['depot', 9, 11], ['upgradeDepot', 9, 11], ['depot', 13, 11], ['upgradeDepot', 13, 11],
  ['depot', 17, 11], ['upgradeDepot', 17, 11], ['depot', 21, 11]];
// Ernte 08.12. („Keine Welle ohne Wahl“): before the beetles of wave 10 the player answers with „Präzision“ on the
// first crossbow at each HQ.
const PIERCE = [['upgrade', 21, 10, 0], ['upgrade', 9, 10, 0]];
export const LEAN_V = [...EAST, ...WEST, ...PIERCE, ...LAB_II, ...MORE, ...LINK_II, ...CHAIN_B];
// QA 08.12. (two networks were a late dead end): the west network has its own oil next to the HQ. Research
// „Kette C“, then pump, refinery and flamers at the west lane (col 11) – „Panzerbrecher“ answers the beetles.
const FLAME_W = [['pump', 3, 12], ['refinery', 4, 13], ['flamer', 9, 11], ['flamer', 9, 9],
  ['upgrade', 9, 11, 1], ['upgrade', 9, 11, 1], ['upgrade', 9, 9, 1], ['upgrade', 9, 9, 1]];
export const SPLIT_F = [...EAST, ...WEST, ...LAB, ...FLAME_W, ...MORE, ['crossbow', 8, 11], ['crossbow', 21, 9]];
// SL-Lead 15.12. (Kurs 2, late waves with a question): a small oil well east of the Vorposten gives the networks kept
// apart an answer in the east too – pump and refinery at the Vorposten, flamers at the col-20 lane.
const FLAME_E = [['pump', 22, 13], ['refinery', 24, 13], ['flamer', 21, 11], ['flamer', 22, 9],
  ['upgrade', 21, 11, 1], ['upgrade', 21, 11, 1], ['upgrade', 22, 9, 1], ['upgrade', 22, 9, 1]];
export const SPLIT_FE = [...EAST, ...WEST, ...LAB, ...FLAME_W, ...FLAME_E, ...MORE, ['crossbow', 8, 11], ['crossbow', 21, 9]];
