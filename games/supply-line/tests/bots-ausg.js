// Bot build lists for map 8 "Ausgeschöpft" (SL-055). Not a test file itself.
// Coordinates: HQ at (12,7). Path: row 4 (cols 17–39) → col 17 down → row 11 (17–30) → col 30 down →
// row 15 (5–30) → col 5 down → row 21 out east. Small forests next to the HQ (14–15,7) and (10–11,10–11)
// run dry first; bigger forests lie north-west (5–7,2–4), west (1–3,9–12), in the loop (21–23,12–14),
// east (33–36,6–9) and south (8–12,17–18). Ore (22–23,6–7), coal (25–26,12–13).

// Two crossbows at the first bend, no supply chain at all.
export const PASSIVE_A = [['crossbow', 15, 5], ['crossbow', 16, 9]];

const OPENING = [
  ['sawmill', 14, 7], ['boltshop', 14, 9], ['crossbow', 15, 5], ['crossbow', 16, 9],
  ['sawmill', 15, 7], ['boltshop', 15, 9], ['crossbow', 16, 7],
  ['sawmill', 10, 10], ['sawmill', 11, 10], ['boltshop', 12, 10],
  ['lab', 13, 11], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'depot2'], ['research', 'reserve'],
];

// Row 15 below the HQ and the north-west forest: the network wanders to the next wood.
const WANDER = [
  ['depot', 14, 11], ['depot', 14, 13], ['crossbow', 12, 14], ['crossbow', 16, 14],
  ['depot', 10, 5], ['depot', 8, 5], ['boltshop', 9, 4],
  ['sawmill', 7, 4], ['sawmill', 7, 3], ['crossbow', 15, 13], ['crossbow', 14, 16],
  ['sawmill', 6, 4], ['sawmill', 6, 3], ['crossbow', 13, 6], ['crossbow', 17, 13],
];

// Chain B in the loop: ore up top, coal below; mortars cover row 4, col 17 and row 11.
const CHAIN_B = [
  ['depot', 16, 8], ['depot', 19, 8], ['depot', 21, 9], ['mine', 22, 7], ['smelter', 20, 9], ['foundry', 20, 7],
  ['mortar', 19, 6], ['depot', 23, 10], ['colliery', 24, 12], ['mortar', 22, 10],
  ['mine', 23, 7], ['colliery', 25, 12], ['crossbow', 18, 10],
  ['sawmill', 22, 12], ['sawmill', 21, 12], ['boltshop', 21, 10],
  ['mortar', 13, 14], ['crossbow', 18, 6], ['crossbow', 24, 9],
];

// Second move: the big west forest before the loop forest runs dry.
const WEST = [
  ['depot', 9, 8], ['depot', 7, 9], ['depot', 5, 10], ['sawmill', 3, 10], ['sawmill', 3, 11], ['boltshop', 6, 11],
  ['sawmill', 2, 10], ['sawmill', 3, 12], ['crossbow', 5, 13], ['crossbow', 11, 13],
];

// Ernte 08.12. („Keine Welle ohne Wahl“): before the beetle column of wave 9 the player answers with „Durchschlag“ on the
// crossbows at the first bend (the mortars of chain B come later).
const PIERCE = [['upgrade', 15, 5, 0], ['upgrade', 16, 7, 0]];
export const MAIN_A = [...OPENING, ...WANDER, ...CHAIN_B.slice(0, 3), ...PIERCE, ...CHAIN_B.slice(3), ...WEST];

// Never moves: the same defence and chain B, but every sawmill stays next to the HQ (wood runs dry in wave 5).
export const STAY_A = MAIN_A.filter(([type, col]) => type !== 'sawmill' || col >= 10).filter(([type, col, row]) => !(type === 'sawmill' && row === 12));
