// Bot build lists for map 11 "Frostsee" (Kapitel III, probe chain F). Not a test file itself.
// Coordinates: lanes on row 3 (west → east), column 31 (down), row 11 (east → west), column 7 (down), row 20 (west → east).
// HQ at (19,7) between the lanes 3 and 11. Forest at the HQ (15–16,7–8) and (24–25,7–8). Ore (25–26,5–6) one depot
// east (23,7), coal (13–14,5–6) one depot west (17,5). Gas by the ice: the lake (12–25,14–17) below lane 11,
// reached by a depot at (19,10); the gas well stands on row 13.

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_F = [['crossbow', 19, 5], ['crossbow', 21, 10]];

// Chain A at the HQ, crossbows for the north lane (row 5) and the middle lane (row 10).
const OPENING = [
  ['sawmill', 16, 8], ['boltshop', 17, 9], ['crossbow', 19, 5], ['crossbow', 21, 10],
  ['sawmill', 16, 7], ['boltshop', 22, 9], ['crossbow', 22, 5], ['crossbow', 17, 10],
];

// Chain B: ore east, coal west, smelter at the HQ.
const CHAIN_B = [['depot', 23, 7], ['mine', 25, 6], ['depot', 17, 5], ['colliery', 14, 5], ['smelter', 22, 6]];

const RESEARCH = [['lab', 21, 4], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// Without flak: more crossbows (with „Durchschlag“ from the spend rule) and mortars for the ground.
export const CROSS_F = [...OPENING, ...CHAIN_B, ['foundry', 21, 5], ['mortar', 23, 10], ...RESEARCH,
  ['sawmill', 24, 8], ['boltshop', 18, 9], ['crossbow', 20, 10], ['crossbow', 18, 5],
  ['upgradeDepot', 19, 7], ['mortar', 16, 10], ['crossbow', 23, 4]];

// Main bot: chain F after wave 2 – gas from the lake, flak works at the HQ, first flak on the lake shore (the air
// route crosses it, v0.145.0), then between the lanes; mortars for the
// ground. Crossbows stay at 6 (the third star).
// Probe Werk-Vorrang (06.12.): Frost slows the smelter; the bot gives the flak works Vorrang before air waves, else
// the foundry (['steerIron'], helpers.js). FLAK_F_NOSTEER is the same list without it (foundry first, built first).
export const FLAK_F = [['steerIron'], ...OPENING, ...CHAIN_B, ['foundry', 21, 5], ['mortar', 23, 10],
  ['depot', 19, 10], ['gaswell', 19, 13], ['flakworks', 18, 10], ['flak', 20, 12], ...RESEARCH,
  ['sawmill', 24, 8], ['boltshop', 18, 9], ['crossbow', 18, 5], ['crossbow', 20, 10], ['mortar', 16, 10],
  ['flak', 21, 7], ['upgradeDepot', 19, 7], ['depot', 21, 12], ['gaswell', 22, 13], ['flak', 23, 6]];

// Probe Werk-Vorrang (06.12.): FLAK_F without Vorrang, but a second mine and smelter right after chain B – more iron
// for gold instead of steering it (the other answer to the frost).
export const FLAK_F_NOSTEER = FLAK_F.slice(1);
export const FLAK2_F = [...FLAK_F_NOSTEER.slice(0, OPENING.length + CHAIN_B.length), ['mine', 25, 5], ['smelter', 22, 7],
  ...FLAK_F_NOSTEER.slice(OPENING.length + CHAIN_B.length)];
