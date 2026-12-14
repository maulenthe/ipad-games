// Bot build lists for map 13 "Gletscher" (Kapitel III: glacier, saboteurs). Not a test file itself.
// Own face (08.12.): the road runs round the glacier like an Ω. Row 21 (west foot, east-bound to column 13), column 13
// (up the west flank), row 3 (over the ice at the top), column 29 / row 9 (round the ore pocket), column 27 (down the
// east flank), row 21 (east foot) to the gate. Glacier: columns 15–25, rows 0–12; meltwater lake (17–23, 13–14) below
// the snout. HQ (17–18, 17–18) in the forefield. Forest (15–16, 16–17), coal (21–22, 16–17). Ore only in the pocket
// (26–27, 5–6) high on the east flank: over the ice or along the flat strip (column 26) beside the east road; it runs
// dry, then the vein on the north edge (19–21, 0–2).

// Two crossbows by the HQ, no supply chain at all.
export const PASSIVE_G = [['crossbow', 14, 19], ['crossbow', 15, 20]];

// Chain A at the HQ, crossbows at the west corner (row 21 / column 13): the enemies pass it first.
const OPENING = [
  ['sawmill', 15, 16], ['boltshop', 16, 18], ['crossbow', 14, 19], ['crossbow', 15, 20],
  ['sawmill', 16, 17], ['boltshop', 17, 19], ['crossbow', 14, 17], ['crossbow', 16, 21],
];

// A depot up the west flank; three to the east corner with its own bolt chain (forest 23–24, 19–20).
const WEST = [['depot', 15, 15]];
const EAST = [['depot', 21, 19], ['depot', 23, 18], ['depot', 25, 17], ['sawmill', 23, 19], ['boltshop', 24, 18],
  ['crossbow', 26, 18], ['crossbow', 26, 19], ['upgrade', 26, 18, 1], ['upgrade', 26, 19, 1]];
const CHAIN_B = [['colliery', 21, 16], ['smelter', 19, 16], ['foundry', 20, 16], ['mortar', 15, 18]];

// The two ways to the ore in the pocket.
const OVER_ICE = [['depot', 20, 15], ['depot', 20, 12], ['depot', 22, 10], ['depot', 24, 8], ['depot', 25, 6], ['mine', 26, 5]];
const STRIP = [['depot', 20, 15], ['depot', 23, 15], ['depot', 25, 13], ['depot', 26, 11], ['depot', 26, 8], ['mine', 26, 5]];

// Gas from the lake, flak works by the HQ, two flak under the air route (row 21) in the forefield.
const CHAIN_F = [['gaswell', 19, 15], ['flakworks', 21, 18], ['flak', 18, 20], ['flak', 20, 20], ['steerIron']];

const FAST = [['upgrade', 14, 19, 1], ['upgrade', 15, 20, 1], ['upgrade', 14, 17, 1], ['upgrade', 16, 21, 1]];

const RESEARCH = [['lab', 16, 19], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// The pocket round the ore sees four pieces of road (row 3, column 29, row 9, column 27): mortars there hit the
// enemies four times – supplied over the same way as the ore.
const POCKET = [['mortar', 26, 7], ['mortar', 27, 8], ['upgrade', 26, 7, 0], ['upgrade', 27, 8, 0]];

// Durchschlag at both corners: beetles (armour 4) come from wave 5.
const PIERCE_A = [['upgrade', 14, 19, 0], ['upgrade', 14, 19, 0]];
const PIERCE_BC = [['upgrade', 26, 18, 0], ['upgrade', 26, 18, 0], ['upgrade', 15, 20, 0], ['upgrade', 15, 20, 0]];
const PIERCE = [...PIERCE_A, ...PIERCE_BC];

// Depot stage II on the way to the ore (the ice carries 40 % less), a second mine and a second smelter for the flak.
const WIDEN = (way) => [...way.filter(([t]) => t === 'depot').map(([, c, r]) => ['upgradeDepot', c, r]), ['mine', 27, 5],
  ['colliery', 22, 16], ['smelter', 22, 15]];

const LATE = [['mortar', 24, 16], ['crossbow', 25, 20], ['mortar', 14, 15], ['sawmill', 17, 21], ['boltshop', 19, 19],
  ['mortar', 26, 16], ['crossbow', 14, 13], ['upgrade', 25, 20, 1], ['mortar', 28, 6]];

// Late air (Staffeln from wave 16): a third flak under the air route (a second flak works only splits the iron).
// Sperrfeuer (12.12.): it stands before the Staffeln, right after the Durchschlag of the west corner (at the end of
// the list 10 ♥, here 12 ♥ with and without the Eisgang delivery; tests/glacier-dodge-try.mjs sweeps the spot).
const AIR_3 = [['flak', 22, 20]];

// Sperrfeuer (12.12.): flyers dodge every second bolt until a flak hit – chain F follows chain B at once, so the two
// flak stand before the twelve flyers of W12 (later: W12 costs 4 ♥, the main bot ends with 6 ♥).
const plan = (way) => [...OPENING, ...WEST, ...FAST, ...EAST, ...way, ...CHAIN_B, ...CHAIN_F, ...POCKET, ...PIERCE_A, ...AIR_3, ...PIERCE_BC,
  ...RESEARCH, ...WIDEN(way), ...LATE];

// Die Tasche wird leer (14.12.): the pocket runs dry around W16; the ore vein on the north edge (19–21, 0–2) lies
// beyond the top road. Over the ice: two depots up the glacier. Along the edge: three, the last beside the road.
const NORTH_ICE = [['depot', 22, 7], ['depot', 22, 4], ['mine', 20, 2], ['mine', 21, 2]];
const NORTH_EDGE = [['depot', 25, 5], ['depot', 23, 4], ['depot', 20, 4], ['mine', 20, 2], ['mine', 21, 2]];

// Main bot: four depots over the ice – slow, but no saboteur reaches the links – and on to the north vein.
export const ICE_G = [...plan(OVER_ICE), ...NORTH_ICE];
// The same without the north vein: the mortars and the flak run dry when the pocket is empty (L18).
export const STAY_G = plan(OVER_ICE);
// Naive: the flat strip beside the east road, no tower at the crossing – saboteurs cut it from wave 7.
export const VALLEY_G = [...plan(STRIP), ...NORTH_EDGE];

// Luftweg: the flak by the west road, far from the air route (row 21). The air passes it by.
export const CORNER_G = [...OPENING, ...WEST, ...FAST, ...EAST, ...OVER_ICE, ...CHAIN_B, ...POCKET, ...PIERCE, ['gaswell', 16, 13],
  ['flakworks', 21, 18], ['flak', 15, 14], ['flak', 16, 15], ['steerIron'], ...RESEARCH, ...WIDEN(OVER_ICE), ...LATE, ...AIR_3];
