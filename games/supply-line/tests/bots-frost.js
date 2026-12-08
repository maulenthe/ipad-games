// Bot build lists for map 11 "Frostsee" (Kapitel III, probe chain F). Not a test file itself.
// Coordinates (own face since v0.256.0): a ring round the frozen lake. Lanes: column 31 (up from the south edge),
// row 3 (east → west), column 7 (down), row 20 (west → east, through the crossing (31,20) to the exit).
// HQ at (26,5) in the north-east corner of the ring, where the enemies turn. Forest (23–24,7–8). Coal (20–21,4–5) one
// depot west (23,5), ore (29–30,10–11) one depot south on the east shore (28,9). The lake (11–28,10–16): gas wells on
// its north shore (row 9) need the depot (26,9). The south of the ring is reached only along the east shore.

// Two crossbows at the corner, no supply chain at all.
export const PASSIVE_F = [['crossbow', 29, 5], ['crossbow', 25, 4]];

// Chain A at the HQ, crossbows at the corner: they hit the east lane and the north lane.
const OPENING = [
  ['sawmill', 23, 7], ['boltshop', 25, 8], ['crossbow', 29, 5], ['crossbow', 25, 4],
  ['sawmill', 24, 8], ['boltshop', 28, 8], ['crossbow', 29, 7], ['crossbow', 28, 4],
];

// Chain B: coal west, ore south on the east shore, smelter at the HQ.
const CHAIN_B = [['depot', 23, 5], ['colliery', 21, 5], ['depot', 28, 9], ['mine', 29, 10], ['smelter', 27, 8]];

const RESEARCH = [['lab', 24, 6], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// Along the east shore to the crossing in the south-east, a mortar on the way.
const SHORE = [['depot', 28, 11], ['mortar', 30, 13], ['depot', 29, 13], ['depot', 29, 16], ['mortar', 29, 19]];
const SOUTH = [['depot', 27, 18], ['mortar', 24, 18]];

// Without flak: the same ground defence, one crossbow more at the crossing.
export const CROSS_F = [...OPENING, ...CHAIN_B, ['foundry', 26, 8], ['mortar', 22, 4], ...RESEARCH,
  ['upgradeDepot', 26, 5], ...SHORE, ['crossbow', 30, 17], ...SOUTH];

// Main bot: chain F after wave 2 – gas from the north shore, flak works at the HQ, the first flak at the corner where
// the flyers leave the ring, the second on the shore under their line over the lake, the third at the crossing.
// Crossbows stay at 6 (the third star).
// Probe Werk-Vorrang (06.12.): Frost slows the smelter; the bot gives the flak works Vorrang before air waves, else
// the foundry (['steerIron'], helpers.js). FLAK_F_NOSTEER is the same list without it (foundry first, built first).
export const FLAK_F = [['steerIron'], ...OPENING, ...CHAIN_B, ['foundry', 26, 8], ['mortar', 22, 4],
  ['depot', 26, 9], ['gaswell', 25, 10], ['flakworks', 26, 7], ['flak', 28, 7], ...RESEARCH,
  ['flak', 23, 9], ['depot', 28, 11], ['mortar', 30, 13], ['upgradeDepot', 26, 5], ['gaswell', 24, 9], ...SHORE.slice(2),
  ['flak', 27, 17], ['mine', 30, 11], ['smelter', 27, 9], ...SOUTH];

// Probe Werk-Vorrang (06.12.): FLAK_F without Vorrang, but a second mine and smelter right after the first flak – more
// iron for gold instead of steering it (the other answer to the frost).
export const FLAK_F_NOSTEER = FLAK_F.slice(1);
const SECOND = (o) => (o[1] === 30 && o[2] === 11) || (o[1] === 27 && o[2] === 9);
const FIRST_FLAK = FLAK_F_NOSTEER.findIndex((o) => o[0] === 'flak') + 1;
export const FLAK2_F = [...FLAK_F_NOSTEER.slice(0, FIRST_FLAK), ['mine', 30, 11], ['smelter', 27, 9],
  ...FLAK_F_NOSTEER.slice(FIRST_FLAK).filter((o) => !SECOND(o))];
