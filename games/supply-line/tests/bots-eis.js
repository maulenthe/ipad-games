// Bot build lists for map 12 "Eisgang" (Kapitel III, winter rule: the ice breaks after wave 7). Not a test file itself.
// Coordinates: lanes on row 6 (east), column 25 (down), row 12 (west, over the river), column 7 (down), row 19 (east).
// HQ at (13,15). River: columns 17–18 (rows 0–8), 18–19 (rows 8–16), 19–20 (rows 16–25); bridges at (17–18, 2–3) and
// (19–20, 22–23). Coal at the HQ (9–10,16–17), ore only on the far bank: (21–22,13–14) over the ice, (20–21,4–5) at
// the north bridge. Forest at the HQ (10–11,13–14) and (15–16,17–18).

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_E = [['crossbow', 13, 13], ['crossbow', 14, 18]];

// Chain A at the HQ, crossbows for the middle lane (row 12) and the south lane (row 19).
const OPENING = [
  ['sawmill', 11, 14], ['boltshop', 12, 14], ['crossbow', 13, 13], ['crossbow', 14, 18],
  ['sawmill', 15, 17], ['boltshop', 12, 17], ['crossbow', 16, 13], ['crossbow', 11, 18],
];

// Chain B over the ice: two depots reach the ore on the far bank, coal at the HQ, mortars between the lanes.
const ICE_B = [['depot', 17, 15], ['depot', 20, 15], ['mine', 21, 13], ['colliery', 10, 16], ['smelter', 16, 15],
  ['foundry', 15, 14], ['mortar', 16, 16]];

// The long way: six depots to the north bridge and the ore beside it (carries on after the thaw).
const NORTH = [['depot', 14, 13], ['depot', 14, 10], ['depot', 14, 7], ['depot', 15, 5], ['depot', 16, 3], ['depot', 19, 3],
  ['mine', 20, 4]];

// Doppelmagazin on the four crossbows: the cheapest step for the runner rushes.
const FAST = [['upgrade', 13, 13, 1], ['upgrade', 14, 18, 1], ['upgrade', 16, 13, 1], ['upgrade', 11, 18, 1]];

const RESEARCH = [['lab', 12, 13], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

const LATE = [['sawmill', 11, 13], ['boltshop', 13, 17], ['mortar', 11, 16], ['crossbow', 13, 18]];

// Chain F at the ice. Luftweg (05.12.): flyers follow the river (column 18) down to the south bridge – the flak stands
// on the bank, beside the ice depot and south of it, both with Zeitzünder.
const GAS = [['gaswell', 17, 14], ['flakworks', 15, 15]];
const FLAK_BANK = [['flak', 17, 13], ['flak', 17, 17], ['upgrade', 17, 13, 0]];

// Naive: only the ice – after wave 7 the ore is gone, the mortars and the flak run dry.
export const ICE_E = [...OPENING, ...ICE_B, ...FAST, ...GAS, ...FLAK_BANK, ...RESEARCH, ...LATE, ['mortar', 15, 16],
  ['upgrade', 17, 17, 0]];

// Main bot: over the ice first, the way to the north bridge before the thaw, the flak on the bank.
export const BRIDGE_E = [...OPENING, ...ICE_B, ...FAST, ...NORTH, ...GAS, ...FLAK_BANK, ...RESEARCH, ...LATE, ['mortar', 16, 11],
  ['upgrade', 17, 17, 0]];

// The flak plan from before the Luftweg: flak at the HQ lanes (rows 12 and 19) – the air passes it on the river.
export const CORNER_E = [...OPENING, ...ICE_B, ...FAST, ...NORTH, ...GAS, ['flak', 13, 11], ['flak', 11, 17],
  ['upgrade', 13, 11, 0], ...RESEARCH, ...LATE, ['mortar', 16, 11], ['upgrade', 11, 17, 0]];
