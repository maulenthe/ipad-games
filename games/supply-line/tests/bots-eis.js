// Bot build lists for map 12 "Eisgang" (Kapitel III, winter rule: the ice breaks after wave 7). Not a test file itself.
// Own face (08.12.): a river knee. North arm columns 24–25 (rows 0–13), west arm rows 12–13 (columns 0–25), one bridge
// at the top of the north arm (24–25, 0–1). The HQ (11,8) stands inside the knee. Road: row 2 (east bank, west-bound),
// column 26 (down), row 14 (south bank, west), column 10 (down), row 22 (the loop, east), column 36 to the gate.
// Coal (7–8,9–10) and forest (9–11,5–6), (15–16,10–11) at the HQ. Ore only beyond the river: west bank (6–7,16–17) over
// the ice, east bank (27–28,4–5) over the bridge.

// Two crossbows by the HQ, no supply chain at all.
export const PASSIVE_E = [['crossbow', 12, 11], ['crossbow', 14, 11]];

// Chain A at the HQ, crossbows on the bank of the west arm (row 11): they reach the south-bank road (row 14).
const OPENING = [
  ['sawmill', 11, 6], ['boltshop', 13, 7], ['crossbow', 12, 11], ['crossbow', 14, 11],
  ['sawmill', 10, 6], ['boltshop', 13, 6], ['crossbow', 10, 11], ['crossbow', 11, 11],
];

// Chain B over the ice: three depots reach the ore on the west bank, coal at the HQ, a mortar on the bank.
const ICE_B = [['depot', 8, 8], ['depot', 8, 11], ['depot', 8, 14], ['mine', 6, 16], ['colliery', 8, 9], ['smelter', 14, 8],
  ['foundry', 14, 9], ['mortar', 13, 10]];

// The long way: seven depots along the north edge, over the bridge to the ore on the east bank (carries on after the thaw).
const NORTH = [['depot', 13, 5], ['depot', 15, 3], ['depot', 17, 1], ['depot', 20, 1], ['depot', 23, 1], ['depot', 26, 1],
  ['depot', 27, 1], ['mine', 27, 3], ['mine', 28, 3], ['smelter', 14, 7]];

// Doppelmagazin on the four crossbows: the cheapest step for the runner rushes.
const FAST = [['upgrade', 12, 11, 1], ['upgrade', 14, 11, 1], ['upgrade', 10, 11, 1], ['upgrade', 11, 11, 1]];

const RESEARCH = [['lab', 10, 9], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// The bank line: depots along the inner bank of the knee, crossbows and mortars that see both roads (row 14, column 26).
const BANK = [['depot', 18, 9], ['mortar', 17, 11], ['depot', 21, 9], ['crossbow', 20, 11],
  ['crossbow', 23, 10], ['upgrade', 20, 11, 1], ['upgrade', 23, 10, 1], ['mortar', 19, 10], ['upgrade', 17, 11, 0],
  ['depot', 21, 6], ['mortar', 23, 7], ['crossbow', 23, 5], ['upgrade', 23, 5, 1]];
const BANK2 = [['sawmill', 11, 5], ['boltshop', 13, 8]];

const LATE = [['upgrade', 19, 10, 0], ['upgrade', 23, 7, 0], ['sawmill', 9, 6], ['crossbow', 9, 11], ['mortar', 22, 8],
  ['upgrade', 17, 11, 0], ['upgrade', 20, 11, 0], ['upgrade', 23, 10, 0]];

// Chain F at the ice. Luftweg: flyers follow the north arm and the west arm to column 14 – the flak stands on the bank
// of the west arm (17,10) and by the HQ (12,10), both with Zeitzünder. The first bank depot (15,9) comes with the gas.
const GAS = [['gaswell', 13, 11], ['flakworks', 14, 10], ['depot', 15, 9]];
const FLAK_BANK = [['flak', 17, 10], ['flak', 12, 10], ['upgrade', 17, 10, 0]];

// Naive: only the ice – after wave 7 the ore is gone, the mortars and the flak run dry.
export const ICE_E = [...OPENING, ...ICE_B, ...FAST, ...GAS, ...FLAK_BANK, ...BANK, ...BANK2, ...RESEARCH, ...LATE, ['mortar', 13, 9],
  ['upgrade', 12, 10, 0]];

// Main bot: over the ice first, the way to the bridge before the thaw, the flak on the bank.
export const BRIDGE_E = [...OPENING, ...ICE_B, ...FAST, ...NORTH, ...GAS, ...FLAK_BANK, ...BANK, ...BANK2, ...RESEARCH, ...LATE, ['mortar', 13, 9],
  ['upgrade', 12, 10, 0]];

// The flak far from the river: west of the HQ and by the coal – the air passes it on the river.
export const CORNER_E = [...OPENING, ...ICE_B, ...FAST, ...NORTH, ...GAS, ['flak', 6, 7], ['flak', 9, 8],
  ['upgrade', 6, 7, 0], ...BANK, ...BANK2, ...RESEARCH, ...LATE, ['mortar', 13, 9], ['upgrade', 9, 8, 0]];
