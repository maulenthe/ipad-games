// Bot build lists for map 13 "Gletscher" (Kapitel III: glacier, cableway, saboteurs). Not a test file itself.
// Coordinates: lanes on row 3 (east), column 30 (down), row 11, column 35 (down), row 19 (west, the valley lane),
// column 7 (up), row 7 (west to the exit). HQ at (10,15) in the corner of row 19 and column 7.
// Glacier (slope): columns 18–21, rows 0–17; row 18 is the flat valley. Forest (8–9,11–12) and (12–13,17–18),
// coal (13–14,13–14), frozen tarn (12–15,9–11) for gas. Ore only beyond the glacier (22–23,15–16).

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_G = [['crossbow', 8, 17], ['crossbow', 9, 18]];

// Chain A at the HQ, crossbows in the corner of the two lanes (column 7 and row 19).
const OPENING = [
  ['sawmill', 12, 17], ['boltshop', 11, 17], ['crossbow', 8, 17], ['crossbow', 9, 18],
  ['sawmill', 9, 12], ['boltshop', 9, 14], ['crossbow', 8, 14], ['crossbow', 11, 18],
];

// The first depot towards the glacier is the hub of chain B (relieves the HQ); the first mortar in the corner.
const HUB = [['depot', 9, 16], ['depot', 12, 16], ['depot', 9, 13]];
// Luftweg (05.12.): flyers cut over the glacier and the tarn to row 11 – two crossbows at the tarn meet them.
const TARN = [['crossbow', 10, 11], ['crossbow', 11, 11]];
const CHAIN_B = [['colliery', 13, 14], ['smelter', 12, 15], ['foundry', 13, 15], ['mortar', 10, 17]];

// The three ways to the ore beyond the glacier.
const OVER_ICE = [['depot', 14, 15], ['depot', 17, 15], ['depot', 20, 15], ['mine', 22, 15]];
const VALLEY = [['depot', 14, 18], ['depot', 17, 18], ['depot', 20, 18], ['depot', 23, 18], ['mine', 22, 16]];
const CABLE = [['cableway', 15, 16], ['mine', 22, 16]];

// Gas from the tarn, flak works by the hub, two flak at the tarn under the air route.
const CHAIN_F = [['gaswell', 12, 12], ['flakworks', 13, 16], ['flak', 11, 12]];

const FAST = [['upgrade', 8, 17, 1], ['upgrade', 9, 18, 1], ['upgrade', 8, 14, 1], ['upgrade', 11, 18, 1]];

const RESEARCH = [['lab', 11, 14], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

const LATE = [['flak', 10, 12], ['mortar', 10, 18], ['sawmill', 12, 18], ['boltshop', 10, 14], ['mortar', 8, 15], ['crossbow', 14, 17]];

const plan = (way) => [...OPENING, ...HUB, ...TARN, ...FAST, ...way, ...CHAIN_B, ...CHAIN_F, ...RESEARCH, ...LATE];

// Main bot: three depots over the glacier – slow, but no saboteur reaches the links.
export const ICE_G = plan(OVER_ICE);
// The cableway: one costly building, fast, out of the saboteurs' reach.
export const CABLE_G = plan(CABLE);
// Naive: the flat valley beside the path, no tower at the crossing – saboteurs cut it from wave 7.
export const VALLEY_G = plan(VALLEY);

// Luftweg (05.12.): the old plan – all towers in the corner of the lanes, flak at the HQ. The air passes it by.
export const CORNER_G = [...OPENING, ...HUB, ...FAST, ...OVER_ICE, ...CHAIN_B, ['gaswell', 12, 12], ['flakworks', 13, 16],
  ['flak', 8, 16], ...RESEARCH, ['mortar', 10, 18], ['flak', 8, 13], ['sawmill', 12, 18], ['boltshop', 10, 14], ['mortar', 8, 15],
  ['crossbow', 14, 17]];
