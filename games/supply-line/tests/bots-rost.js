// Bot build lists for map 4 "Rostfluss" (SL-032). Not a test file itself.
// Coordinates: HQ at (13,12) west of the river. River in columns 19–20 (north) and 21–22 (south),
// bridges at (21–22, 13–14) and (21–22, 22–23). Ore (25–26, 11–12) and coal (25–26, 14–15) lie east.
// The path crosses the river on row 9 and row 18; the exit is on the east bank (column 30, bottom).

// Two crossbows next to the HQ, no supply chain at all.
export const PASSIVE_R = [['crossbow', 12, 10], ['crossbow', 16, 10]];

// Chain A next to the HQ, crossbows on row 9 and a depot south for row 18.
const OPENING = [
  ['sawmill', 10, 12], ['boltshop', 12, 12], ['crossbow', 12, 10], ['crossbow', 16, 10],
  ['sawmill', 10, 13], ['boltshop', 12, 13], ['crossbow', 14, 10],
  ['depot', 12, 16], ['crossbow', 10, 17], ['crossbow', 13, 17],
];

const RESEARCH = [['lab', 15, 13], ['research', 'depot2'], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'reserve']];

// Stays on the west bank: crossbows only, the river is never crossed.
export const WEST_R = [...OPENING, ['sawmill', 10, 11], ['boltshop', 11, 14], ['depot', 17, 13], ...RESEARCH,
  ['crossbow', 11, 17], ['crossbow', 17, 11], ['crossbow', 11, 10], ['sawmill', 15, 15], ['boltshop', 14, 15],
  ['crossbow', 10, 16], ['crossbow', 17, 16]];

// Over the bridge: two depots to the bridge, one on the far bank, chain B there and mortars at the
// path on both banks. A depot south of the east bank guards the exit. 5 depots – breaks the challenge (4), see LEAN_R in rostfluss.test.js.
export const BRIDGE_R = [...OPENING,
  ['depot', 17, 13], ['depot', 20, 13], ['depot', 23, 13],
  ['mine', 25, 11], ['colliery', 25, 14], ['smelter', 24, 12], ['foundry', 24, 14],
  ['mortar', 24, 11], ['depot', 23, 16], ['mortar', 25, 17],
  ...RESEARCH,
  ['mine', 25, 12], ['colliery', 25, 15], ['smelter', 25, 13], ['foundry', 24, 15],
  ['crossbow', 14, 17], ['mortar', 18, 11], ['crossbow', 24, 17], ['mortar', 26, 16],
  ['sawmill', 10, 11], ['boltshop', 11, 14]];

// CEO 12.12. („Leitstelle mit eigenem Moment“): the HQ takes the Leitstelle before the crossing (tier I needs no
// research). Every depot reaches one tile further, so the far-bank depot one row lower (23,14) carries chain B and
// the south-east mortars at once: the bridge layout with 4 depots – the third star – without the south-east depot.
const swap = (o) => (o[0] === 'depot' && o[1] === 23 && o[2] === 13 ? ['depot', 23, 14] : o);
const LEAN_BRIDGE = BRIDGE_R.filter((o) => !(o[0] === 'depot' && o[1] === 23 && o[2] === 16)).map(swap);
const CROSS = LEAN_BRIDGE.findIndex((o) => o[0] === 'depot' && o[1] === 17 && o[2] === 13);
export const LEIT_R = [...LEAN_BRIDGE.slice(0, CROSS), ['upgradeDepot', 13, 12, 0], ...LEAN_BRIDGE.slice(CROSS)];
