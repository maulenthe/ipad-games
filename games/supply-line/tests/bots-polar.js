// Bot build lists for map 15 "Polarnacht" (finale of Kapitel III: two fronts at a frozen fjord). Not a test file.
// Coordinates: north front on rows 1, 5 and 9 (column 30 and 9 between), gate east; south front on rows 15, 19 and 23
// (columns 10 and 30 between), gate west. Fjord on rows 11–12, bridge at (27–28, 11–12), the ice breaks after wave 8.
// HQ at (19,6), Vorposten at (19,20). North bank: forest (15–16,7–8), (24–25,6–7), coal (13–14,7–8). South bank: ore at
// the fjord (24–25,13–14), forest (16–17,20–21), (34–36,17–18), coal far west (3–4,17–18).

// One crossbow at each camp, no supply chain at all.
export const PASSIVE_P = [['crossbow', 18, 8], ['crossbow', 21, 22]];

// Chain A on both banks: bolts at the HQ and at the Vorposten, crossbows between the inner lanes.
// One crossbow per front first (the Vorposten starts with 20 bolts), then the bolt shops.
const OPEN_N = [['crossbow', 18, 8], ['crossbow', 20, 18], ['sawmill', 16, 7], ['boltshop', 17, 8], ['crossbow', 22, 8]];
const OPEN_S = [['sawmill', 17, 20], ['boltshop', 18, 22], ['crossbow', 21, 22]];
const MORE_A = [['crossbow', 21, 3], ['sawmill', 16, 8], ['crossbow', 22, 18], ['sawmill', 17, 21]];
// Chain B over the ice: coal at the HQ, two depots to the ore on the south bank, mortars on the north shore.
const ICE_B = [['depot', 16, 6], ['colliery', 14, 7], ['depot', 21, 10], ['depot', 21, 13], ['mine', 24, 13],
  ['smelter', 19, 10], ['foundry', 20, 10], ['mortar', 23, 10]];
// The south bank joins the ice depot (21,13): one network until the thaw.
const SOUTH_LINK = [['depot', 21, 18], ['depot', 21, 16]];
// The bridge: two depots along the north shore, one on the south end – the mine stays with the HQ after the thaw.
const BRIDGE = [['depot', 24, 10], ['depot', 27, 10], ['depot', 27, 13]];
// The south network joins the bridge too: grenades and shrapnel for the south front after the thaw.
const BRIDGE_S = [['depot', 27, 16], ['depot', 24, 16]];
// Saboteurs (06.12.): two depots on the south shore join the ice depot (21,13) to the bridge depot (27,13). Then the
// south bank has two crossings over the south path (21,13–21,16 and 27,13–27,16): a cut one does not cut it off.
const SHORE = [['depot', 23, 14], ['depot', 26, 14]];
const FAST = [['upgrade', 18, 8, 1], ['upgrade', 22, 8, 1], ['upgrade', 21, 22, 1], ['upgrade', 20, 18, 1]];
// Luftweg (05.12.): flyers and airships follow the fjord from the west and turn to the north gate at the east edge.
// The flak stands at the shores: on the north bank beside the smelter, on the south bank at the ice depot.
const FLAK = [['gaswell', 20, 13], ['flakworks', 22, 10], ['flak', 18, 10], ['flak', 19, 13]];
// The flak plan from before the Luftweg: one flak in the north lanes, one in the south lanes – far from the fjord.
const FLAK_LANES = [['gaswell', 18, 10], ['flakworks', 22, 10], ['flak', 20, 4], ['flak', 23, 17]];
const LAB = [['lab', 17, 6], ['research', 'ammoEff'], ['research', 'depot2'], ['research', 'doubleShift'], ['research', 'reserve']];
const LATE = [['mortar', 22, 17], ['flak', 25, 10], ['mortar', 14, 6], ['crossbow', 19, 22], ['flak', 29, 10],
  ['upgrade', 23, 10, 1], ['upgrade', 22, 17, 1], ['mortar', 23, 18], ['crossbow', 18, 3]];
// Without the bridge: one depot on the north shore for the second flak (the first bridge depot of BRIDGE).
const LATE_SHORE = [['depot', 24, 10], ...LATE.filter((o) => o[0] !== 'flak'), ['flak', 25, 10]];

// Naive: only the ice – after wave 8 the ore is gone for the HQ and the mortars and flak run dry.
export const ICE_P = [...OPEN_N, ...OPEN_S, ...ICE_B, ...FAST, ...SOUTH_LINK, ...FLAK, ...MORE_A, ...LAB, ...LATE_SHORE];
// Main bot: over the ice first, the bridge before the thaw, both banks on one network over it, two crossings over the
// south path against the saboteurs.
export const BRIDGE_P = [...OPEN_N, ...OPEN_S, ...ICE_B, ...FAST, ...SOUTH_LINK, ...FLAK, ...BRIDGE, ...SHORE, ...BRIDGE_S,
  ...MORE_A, ...LAB, ...LATE];
// The bridge plan with one crossing only: the saboteurs cut the south bank off (loses W13 on Normal).
export const SINGLE_P = BRIDGE_P.filter((o) => !SHORE.includes(o));
// The old corner: the bridge plan with the flak in the lanes, as before the Luftweg – the air passes it on the fjord.
export const CORNER_P = [...OPEN_N, ...OPEN_S, ...ICE_B, ...FAST, ...SOUTH_LINK, ...FLAK_LANES, ...BRIDGE, ...SHORE, ...BRIDGE_S, ...MORE_A,
  ...LAB, ['mortar', 22, 17], ['flak', 15, 6], ['mortar', 14, 6], ['crossbow', 19, 22], ['flak', 19, 16],
  ['upgrade', 23, 10, 1], ['upgrade', 22, 17, 1], ['mortar', 23, 18], ['crossbow', 18, 3]];
// Each bank alone: a depot chain west of the Vorposten to the small coal field – the south bank makes its own iron, the
// north keeps its crossbows (and the stock of the ice weeks) after the thaw.
const WEST = [['depot', 17, 22], ['depot', 14, 22], ['depot', 11, 22], ['depot', 8, 22], ['depot', 6, 20], ['colliery', 4, 18],
  ['smelter', 22, 20], ['foundry', 23, 20], ['flakworks', 22, 21]];
export const ALONE_P = [...OPEN_N, ...OPEN_S, ...SOUTH_LINK, ...MORE_A, ['boltshop', 20, 22], ...ICE_B, ...FAST, ...WEST, ...FLAK,
  ...LAB, ...LATE_SHORE, ['crossbow', 23, 8], ['upgrade', 21, 3, 1]];

